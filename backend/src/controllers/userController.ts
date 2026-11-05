import type { Request, Response } from 'express';
import User from '../models/User.js';
import '../models/Badge.js';

export const getUserProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const user = await User.findById(id)
      .populate('unlockedBadges')
      .select('-passwordHash');

    if (!user) {
      res.status(404).json({ message: 'Usuario no encontrado' });
      return;
    }

    // Calcula el Ranking de la isla basado en la XP
    const higherRankedUsersCount = await User.countDocuments({ xp: { $gt: user.xp } });
    const islandRanking = higherRankedUsersCount + 1;

    // Calcula el rango en texto según el nivel
    let rankName = "Turista Novato";
    if (user.level >= 4 && user.level <= 6) rankName = "Explorador";
    if (user.level >= 7) rankName = "Chicharrero Pro";

    // Calcula la XP necesaria para el próximo nivel
    const nextLevelXp = (user.level + 1) * 250;

    res.status(200).json({
      _id: user._id,
      username: user.username,
      avatarUrl: user.avatarUrl,
      level: user.level,
      xp: user.xp,
      nextLevelXp,
      rankName,
      islandRanking,
      consecutiveDays: user.consecutiveDays,
      visitedMunicipalities: user.visitedMunicipalities,
      unlockedBadges: user.unlockedBadges,
      createdAt: user.createdAt
    });
  } catch (error) {
    res.status(500).json({ message: 'Error del servidor al obtener el perfil', error });
  }
};