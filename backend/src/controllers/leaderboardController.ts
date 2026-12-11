import type { Request, Response } from 'express';
import User from '../models/User.js';

interface AuthRequest extends Request {
  user?: {
    id?: string;
    _id?: string;
    role?: string;
  };
}

const VALID_SORT_FIELDS = ['xp', 'level', 'coins', 'consecutiveDays'] as const;
type SortField = (typeof VALID_SORT_FIELDS)[number];

const getSortField = (raw: unknown): SortField => {
  if (typeof raw === 'string' && VALID_SORT_FIELDS.includes(raw as SortField)) {
    return raw as SortField;
  }
  return 'xp';
};

export const getLeaderboard = async (req: Request, res: Response): Promise<void> => {
  try {
    const limit = Math.min(Math.max(Number(req.query.limit) || 10, 1), 50);
    const page = Math.max(Number(req.query.page) || 1, 1);
    const skip = (page - 1) * limit;
    const sortBy = getSortField(req.query.sortBy);

    const filter = { role: 'tourist' as const };

    const [users, total] = await Promise.all([
      User.find(filter)
        .select('username xp level coins consecutiveDays visitedMunicipalities avatarUrl')
        .sort({ [sortBy]: -1, createdAt: 1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    const ranking = users.map((user, index) => ({
      rank: skip + index + 1,
      _id: user._id,
      username: user.username,
      xp: user.xp,
      level: user.level,
      coins: user.coins,
      consecutiveDays: user.consecutiveDays,
      visitedMunicipalitiesCount: user.visitedMunicipalities?.length ?? 0,
      avatarUrl: user.avatarUrl ?? null,
    }));

    res.status(200).json({
      sortBy,
      ranking,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error al obtener la clasificación:', error);
    res.status(500).json({ message: 'Error al obtener la clasificación' });
  }
};

export const getMyRank = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id ?? req.user?._id;
    if (!userId) {
      res.status(401).json({ message: 'No autenticado' });
      return;
    }

    const sortBy = getSortField(req.query.sortBy);
    const currentUser = await User.findById(userId)
      .select('username xp level coins consecutiveDays visitedMunicipalities avatarUrl role createdAt')
      .lean();

    if (!currentUser) {
      res.status(404).json({ message: 'Usuario no encontrado' });
      return;
    }

    const currentValue = currentUser[sortBy];

    // Mismo criterio de desempate que getLeaderboard (más puntos o misma puntuación pero cuenta más antigua)
    const higherRankedCount = await User.countDocuments({
      role: 'tourist',
      $or: [
        { [sortBy]: { $gt: currentValue } },
        { [sortBy]: currentValue, createdAt: { $lt: currentUser.createdAt } },
      ],
    });

    res.status(200).json({
      sortBy,
      rank: higherRankedCount + 1,
      user: {
        _id: currentUser._id,
        username: currentUser.username,
        xp: currentUser.xp,
        level: currentUser.level,
        coins: currentUser.coins,
        consecutiveDays: currentUser.consecutiveDays,
        visitedMunicipalitiesCount: currentUser.visitedMunicipalities?.length ?? 0,
        avatarUrl: currentUser.avatarUrl ?? null,
      },
    });
  } catch (error) {
    console.error('Error al calcular tu posición:', error);
    res.status(500).json({ message: 'Error al calcular tu posición' });
  }
};