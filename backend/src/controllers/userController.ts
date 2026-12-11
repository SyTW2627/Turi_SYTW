import type { Request, Response } from 'express';
import User from '../models/User.js';
import '../models/Badge.js';
import mongoose from 'mongoose';
import type { AuthRequest } from '../middlewares/authMiddleware.js';

// Perfil propio: datos privados (monedas, rol) del usuario autenticado
export const getMyProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const user = await User.findById(req.user?.id).select('username role coins xp level');
    if (!user) {
      res.status(404).json({ message: 'Usuario no encontrado' });
      return;
    }
    res.status(200).json(user);
  } catch (error) {
    console.error('Error al obtener tu perfil:', error);
    res.status(500).json({ message: 'Error del servidor al obtener tu perfil' });
  }
};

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
      email: user.email,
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
    console.error('Error al obtener el perfil:', error);
    res.status(500).json({ message: 'Error del servidor al obtener el perfil' });
  }
};

export const getPublicUserProfile = async (req: Request, res: Response): Promise<Response | void> => {
  try {
    const { id } = req.params;
    if (!id || typeof id !== 'string' || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'ID de usuario inválido' });
      return;
    }

    const user = await User.findById(id)
      .select('-passwordHash -password -email');

      if (!user) {
        res.status(404).json({ message: 'Usuario no encontrado' });
        return;
      }

      try {
        await user.populate('unlockedBadges');
      } catch {
        try {
          await user.populate('badges');
        } catch {
          // Si no tiene badges, simplemente continúa sin ellos
        }
      }

      const userXp = user.xp || 0;
      const userLevel = user.level || 1;
      
      const higherRankedUsersCount = await User.countDocuments({ xp: { $gt: user.xp } });
      const islandRanking = higherRankedUsersCount + 1;

      let rankName = "Turista Novato";
      if (userLevel >= 4 && userLevel <= 6) rankName = "Explorador";
      if (userLevel >= 7) rankName = "Chicharrero Pro";

      const nextLevelXp = (userLevel + 1) * 250;

    const rawBadges = user.unlockedBadges || (user as any).badges || [];
    const formattedBadges = Array.isArray(rawBadges)
      ? rawBadges.filter((b: any) => typeof b === 'object' && b !== null)
      : [];

      return res.status(200).json({
        success: true,
        data: {
          _id: user._id,
          username: user.username,
          avatarUrl: user.avatarUrl,
          level: userLevel,
          xp: userXp,
          nextLevelXp,
          rankName,
          islandRanking,
          consecutiveDays: user.consecutiveDays || 0,
          visitedMunicipalities: user.visitedMunicipalities || [],
          badges: formattedBadges,
          createdAt: user.createdAt
        }
      });
    } catch (error) {
    console.error('Error al obtener el perfil público:', error);
    return res.status(500).json({ 
      success: false, 
      message: 'Error del servidor al obtener el perfil',
      error: error instanceof Error ? error.message : error 
    });
  }
};

export const updateMyProfile = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      res.status(401).json({ message: 'No autenticado' });
      return;
    }

    const { username, email, avatarUrl } = req.body as {
      username?: string;
      email?: string;
      avatarUrl?: string;
    };

    const updateFields: Record<string, string> = {};
    if (username && username.trim()) updateFields.username = username.trim();
    if (email && email.trim()) updateFields.email = email.trim();
    if (avatarUrl) updateFields.avatarUrl = avatarUrl;

    const updatedUser = await User.findByIdAndUpdate(userId, updateFields, {
      returnDocument: 'after',
      runValidators: true,
    }).select('-passwordHash');

    if (!updatedUser) {
      res.status(404).json({ message: 'Usuario no encontrado' });
      return;
    }

    res.status(200).json({
      _id: updatedUser._id,
      username: updatedUser.username,
      email: updatedUser.email,
      avatarUrl: updatedUser.avatarUrl,
    });
  } catch (error) {
    console.error('Error al actualizar el perfil:', error);
    res.status(500).json({ message: 'Error del servidor al actualizar el perfil' });
  }
};