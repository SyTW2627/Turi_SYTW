import type { Response } from 'express';
import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import type { AuthRequest } from '../middlewares/authMiddleware.js';
import User from '../models/User.js';
import Business from '../models/Business.js';
import Mission from '../models/Mission.js';
import Publication from '../models/Publication.js';
import Reward from '../models/Reward.js';
import Coupon from '../models/Coupon.js';

const VALID_ROLES = ['tourist', 'business', 'admin'] as const;
type UserRole = (typeof VALID_ROLES)[number];

const isDuplicateKeyError = (error: unknown): boolean =>
  typeof error === 'object' &&
  error !== null &&
  'code' in error &&
  (error as { code?: number }).code === 11000;

const escapeRegex = (value: string): string =>
  value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Genera los últimos N días en formato YYYY-MM-DD para rellenar huecos en las gráficas
const buildLastDays = (days: number): { startDate: Date; days: { date: string; label: string }[] } => {
  const result: { date: string; label: string }[] = [];
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  const startDate = new Date(today);
  startDate.setUTCDate(today.getUTCDate() - (days - 1));

  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setUTCDate(today.getUTCDate() - i);
    const iso = d.toISOString().slice(0, 10);
    const label = `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
    result.push({ date: iso, label });
  }
  return { startDate, days: result };
};

// ===================== CRUD DE USUARIOS =====================

export const getAllUsersAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const role = typeof req.query.role === 'string' ? req.query.role.trim() : '';

    const filter: Record<string, unknown> = {};
    if (role && VALID_ROLES.includes(role as UserRole)) {
      filter.role = role;
    }
    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      filter.$or = [{ username: regex }, { email: regex }];
    }

    const users = await User.find(filter)
      .select('-passwordHash')
      .populate('businessId', 'name municipality')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: users });
  } catch (error) {
    console.error('Error en getAllUsersAdmin:', error);
    res.status(500).json({ success: false, message: 'Error al obtener usuarios' });
  }
};

export const createUserAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { username, email, password, role, businessId, coins, xp, level } = req.body as {
      username?: string;
      email?: string;
      password?: string;
      role?: UserRole;
      businessId?: string;
      coins?: number;
      xp?: number;
      level?: number;
    };

    if (!username?.trim() || !email?.trim() || !password || password.length < 6) {
      res.status(400).json({
        success: false,
        message: 'Usuario, email y contraseña (mín. 6 caracteres) son obligatorios',
      });
      return;
    }

    const targetRole: UserRole = role && VALID_ROLES.includes(role) ? role : 'tourist';
    const passwordHash = await bcrypt.hash(password, 10);

    const payload: Record<string, unknown> = {
      username: username.trim(),
      email: email.trim().toLowerCase(),
      passwordHash,
      role: targetRole,
      coins: coins !== undefined ? Math.max(0, Number(coins)) : 0,
      xp: xp !== undefined ? Math.max(0, Number(xp)) : 0,
      level: level !== undefined ? Math.max(1, Number(level)) : 1,
    };

    if (targetRole === 'business' && businessId) {
      if (!mongoose.Types.ObjectId.isValid(businessId)) {
        res.status(400).json({ success: false, message: 'ID de comercio no válido' });
        return;
      }
      payload.businessId = businessId;
    }

    const created = await User.create(payload);
    const populated = await created.populate('businessId', 'name municipality');

    res.status(201).json({
      success: true,
      message: 'Usuario creado correctamente',
      data: populated,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({ success: false, message: 'El nombre de usuario o email ya existe' });
      return;
    }
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ success: false, message: 'Datos de usuario no válidos' });
      return;
    }
    console.error('Error en createUserAdmin:', error);
    res.status(500).json({ success: false, message: 'Error al crear el usuario' });
  }
};

export const updateUserAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'ID de usuario no válido' });
      return;
    }

    const { username, email, role, businessId, coins, xp, level } = req.body as {
      username?: string;
      email?: string;
      role?: UserRole;
      businessId?: string | null;
      coins?: number;
      xp?: number;
      level?: number;
    };

    // Evita que un admin se quite su propio rol por accidente
    if (req.user?.id === id && role && role !== 'admin') {
      res.status(400).json({ success: false, message: 'No puedes quitarte tu propio rol de administrador' });
      return;
    }

    const setFields: Record<string, unknown> = {};
    const unsetFields: Record<string, string> = {};

    if (username?.trim()) setFields.username = username.trim();
    if (email?.trim()) setFields.email = email.trim().toLowerCase();
    if (role && VALID_ROLES.includes(role)) setFields.role = role;
    if (coins !== undefined) setFields.coins = Math.max(0, Number(coins));
    if (xp !== undefined) setFields.xp = Math.max(0, Number(xp));
    if (level !== undefined) setFields.level = Math.max(1, Number(level));

    if (businessId === '' || businessId === null || (role && role !== 'business')) {
      unsetFields.businessId = '';
    } else if (businessId) {
      if (!mongoose.Types.ObjectId.isValid(businessId)) {
        res.status(400).json({ success: false, message: 'ID de comercio no válido' });
        return;
      }
      setFields.businessId = businessId;
    }

    const updateQuery: Record<string, unknown> = { $set: setFields };
    if (Object.keys(unsetFields).length > 0) {
      updateQuery.$unset = unsetFields;
    }

    const updated = await User.findByIdAndUpdate(id, updateQuery, {
      returnDocument: 'after',
      runValidators: true,
    })
      .select('-passwordHash')
      .populate('businessId', 'name municipality');

    if (!updated) {
      res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Usuario actualizado correctamente',
      data: updated,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({ success: false, message: 'El nombre de usuario o email ya está en uso' });
      return;
    }
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ success: false, message: 'Datos de usuario no válidos' });
      return;
    }
    console.error('Error en updateUserAdmin:', error);
    res.status(500).json({ success: false, message: 'Error al actualizar el usuario' });
  }
};

export const deleteUserAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'ID de usuario no válido' });
      return;
    }

    if (req.user?.id === id) {
      res.status(400).json({ success: false, message: 'No puedes eliminar tu propia cuenta de administrador' });
      return;
    }

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Usuario no encontrado' });
      return;
    }

    res.status(200).json({ success: true, message: 'Usuario eliminado correctamente' });
  } catch (error) {
    console.error('Error en deleteUserAdmin:', error);
    res.status(500).json({ success: false, message: 'Error al eliminar el usuario' });
  }
};

// ===================== CRUD DE EMPRESAS =====================

export const createBusinessAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { name, cif, municipality, address } = req.body as {
      name?: string;
      cif?: string;
      municipality?: string;
      address?: string;
    };

    if (!name?.trim() || !cif?.trim() || !municipality?.trim() || !address?.trim()) {
      res.status(400).json({
        success: false,
        message: 'Faltan campos obligatorios (nombre, CIF, municipio o dirección)',
      });
      return;
    }

    const business = await Business.create({
      name: name.trim(),
      cif: cif.trim().toUpperCase(),
      municipality: municipality.trim(),
      address: address.trim(),
    });

    res.status(201).json({
      success: true,
      message: 'Comercio creado correctamente',
      data: business,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({ success: false, message: 'Ya existe un comercio registrado con ese CIF' });
      return;
    }
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ success: false, message: 'Datos del comercio no válidos' });
      return;
    }
    console.error('Error en createBusinessAdmin:', error);
    res.status(500).json({ success: false, message: 'Error al crear el comercio' });
  }
};

export const updateBusinessAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'ID de comercio no válido' });
      return;
    }

    const { name, cif, municipality, address } = req.body as {
      name?: string;
      cif?: string;
      municipality?: string;
      address?: string;
    };

    const updateFields: Record<string, string> = {};
    if (name?.trim()) updateFields.name = name.trim();
    if (cif?.trim()) updateFields.cif = cif.trim().toUpperCase();
    if (municipality?.trim()) updateFields.municipality = municipality.trim();
    if (address?.trim()) updateFields.address = address.trim();

    const updated = await Business.findByIdAndUpdate(id, updateFields, {
      returnDocument: 'after',
      runValidators: true,
    });

    if (!updated) {
      res.status(404).json({ success: false, message: 'Comercio no encontrado' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Comercio actualizado correctamente',
      data: updated,
    });
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      res.status(409).json({ success: false, message: 'Ya existe un comercio registrado con ese CIF' });
      return;
    }
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ success: false, message: 'Datos del comercio no válidos' });
      return;
    }
    console.error('Error en updateBusinessAdmin:', error);
    res.status(500).json({ success: false, message: 'Error al actualizar el comercio' });
  }
};

export const deleteBusinessAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ success: false, message: 'ID de comercio no válido' });
      return;
    }

    const deleted = await Business.findByIdAndDelete(id);
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Comercio no encontrado' });
      return;
    }

    // Limpia referencias en usuarios, recompensas y misiones patrocinadas
    await Promise.all([
      User.updateMany({ businessId: id }, { $unset: { businessId: '' } }),
      Reward.deleteMany({ businessId: id }),
      Mission.updateMany({ sponsorId: id }, { $unset: { sponsorId: '' } }),
    ]);

    res.status(200).json({ success: true, message: 'Comercio eliminado correctamente' });
  } catch (error) {
    console.error('Error en deleteBusinessAdmin:', error);
    res.status(500).json({ success: false, message: 'Error al eliminar el comercio' });
  }
};

// ===================== ESTADÍSTICAS Y GRÁFICOS =====================

export const getAdminDashboardStats = async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { startDate, days: last7Days } = buildLastDays(7);

    const [
      totalUsers,
      totalTourists,
      totalBusinesses,
      totalMissions,
      totalPublications,
      totalRewards,
      activeCoupons,
      redeemedCoupons,
      coinsAgg,
      usersByRoleAgg,
      touristsRankAgg,
      missionsByCategoryAgg,
      completionsByCategoryAgg,
      missionsByMunicipalityAgg,
      pubsByDayAgg,
      couponsByDayAgg,
      usersByDayAgg,
      topBusinesses,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: 'tourist' }),
      Business.countDocuments(),
      Mission.countDocuments(),
      Publication.countDocuments(),
      Reward.countDocuments(),
      Coupon.countDocuments({ status: 'Activo' }),
      Coupon.countDocuments({ status: 'Reclamado' }),
      User.aggregate<{ total: number }>([
        { $match: { role: 'tourist' } },
        { $group: { _id: null, total: { $sum: '$coins' } } },
      ]),
      User.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$role', count: { $sum: 1 } } },
      ]),
      User.aggregate<{ _id: string; count: number }>([
        { $match: { role: 'tourist' } },
        {
          $project: {
            rank: {
              $switch: {
                branches: [
                  { case: { $gte: ['$level', 7] }, then: 'Chicharrero Pro' },
                  { case: { $gte: ['$level', 4] }, then: 'Explorador' },
                ],
                default: 'Turista Novato',
              },
            },
          },
        },
        { $group: { _id: '$rank', count: { $sum: 1 } } },
      ]),
      Mission.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$category', count: { $sum: 1 } } },
      ]),
      Publication.aggregate<{ _id: string; count: number }>([
        {
          $lookup: {
            from: 'missions',
            localField: 'missionId',
            foreignField: '_id',
            as: 'mission',
          },
        },
        { $unwind: '$mission' },
        { $group: { _id: '$mission.category', count: { $sum: 1 } } },
      ]),
      Mission.aggregate<{ _id: string; count: number }>([
        { $group: { _id: '$municipality', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 6 },
      ]),
      Publication.aggregate<{ _id: string; count: number }>([
        { $match: { completedAt: { $gte: startDate } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$completedAt' } }, count: { $sum: 1 } } },
      ]),
      Coupon.aggregate<{ _id: string; count: number }>([
        { $match: { acquiredAt: { $gte: startDate } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$acquiredAt' } }, count: { $sum: 1 } } },
      ]),
      User.aggregate<{ _id: string; count: number }>([
        { $match: { createdAt: { $gte: startDate } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, count: { $sum: 1 } } },
      ]),
      Business.find()
        .select('name municipality totalScannedCoupons')
        .sort({ totalScannedCoupons: -1, name: 1 })
        .limit(5)
        .lean(),
    ]);

    const toMap = (rows: { _id: string; count: number }[]) =>
      new Map(rows.map((r) => [r._id, r.count]));

    const pubsDayMap = toMap(pubsByDayAgg);
    const couponsDayMap = toMap(couponsByDayAgg);
    const usersDayMap = toMap(usersByDayAgg);
    const roleMap = toMap(usersByRoleAgg);
    const rankMap = toMap(touristsRankAgg);
    const completionsCatMap = toMap(completionsByCategoryAgg);

    const activityLast7Days = last7Days.map(({ date, label }) => ({
      date,
      label,
      publications: pubsDayMap.get(date) ?? 0,
      coupons: couponsDayMap.get(date) ?? 0,
      newUsers: usersDayMap.get(date) ?? 0,
    }));

    const missionsByCategory = missionsByCategoryAgg.map((row) => ({
      category: row._id,
      missions: row.count,
      completions: completionsCatMap.get(row._id) ?? 0,
    }));

    const topMunicipalities = missionsByMunicipalityAgg.map((row) => ({
      municipality: row._id,
      missions: row.count,
    }));

    const usersByRank = (['Turista Novato', 'Explorador', 'Chicharrero Pro'] as const).map((name) => ({
      name,
      value: rankMap.get(name) ?? 0,
    }));

    const usersByRole = VALID_ROLES.map((role) => ({
      role,
      count: roleMap.get(role) ?? 0,
    }));

    res.status(200).json({
      success: true,
      data: {
        kpis: {
          totalUsers,
          totalTourists,
          totalBusinesses,
          totalMissions,
          totalPublications,
          totalRewards,
          activeCoupons,
          redeemedCoupons,
          totalCoinsInCirculation: coinsAgg[0]?.total ?? 0,
        },
        activityLast7Days,
        missionsByCategory,
        topMunicipalities,
        usersByRank,
        usersByRole,
        topBusinesses,
      },
    });
  } catch (error) {
    console.error('Error en getAdminDashboardStats:', error);
    res.status(500).json({ success: false, message: 'Error al obtener estadísticas globales' });
  }
};