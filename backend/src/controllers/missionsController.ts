import type { Request, Response } from 'express';
import Mission from '../models/Mission.js';
import User from '../models/User.js';
import '../models/Business.js';
import type { AuthRequest } from '../middlewares/authMiddleware.js';

// Obtener todas las misiones
export const getMissions = async (req: AuthRequest, res: Response): Promise<Response | void> => {
  try {
    const userId = req.user?.id;
    let filter: any = {};

    if (userId) {
      const user = await User.findById(userId).select('completedMissions');
      if (user && user.completedMissions && user.completedMissions.length > 0) {
        filter._id = { $nin: user.completedMissions };
      }
    }

    const availableMissions = await Mission.find(filter).populate('sponsorId');
    return res.status(200).json(availableMissions);
  } catch (error) {
    console.error('Error al obtener misiones:', error);
    return res.status(500).json({ 
      error: 'Error interno del servidor al obtener las misiones' 
    });
  }
};

// Obtener una misión por su ID
export const getMissionById = async (req: AuthRequest, res: Response): Promise<Response | void> => {
  try {
    const { id } = req.params;
    const mission = await Mission.findById(id).populate('sponsorId');

    if (!mission) {
      return res.status(404).json({ error: 'Misión no encontrada' });
    }

    return res.status(200).json(mission);
  } catch (error) {
    console.error('Error al obtener detalle de la misión:', error);
    return res.status(500).json({ 
      error: 'Error al consultar la misión especificada' 
    });
  }
};
// Crear una nueva misión (Solo Admin)
export const createMission = async (req: Request, res: Response): Promise<void> => {
  try {
    const data = { ...req.body };
    if (!data.sponsorId) {
      delete data.sponsorId;
    }

    const newMission = await Mission.create(data);
    const populatedMission = await newMission.populate('sponsorId', 'name');

    res.status(201).json(populatedMission);
  } catch (error) {
    console.error('Error creando misión:', error);
    res.status(400).json({ error: 'Error al crear la misión. Revisa los campos enviados.' });
  }
};

import { grantRewardsToUser } from '../services/xpEngine.js';

// Completar una misión y asignar XP + Monedas al usuario
export const completeMission = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { imageUrl } = req.body;
    // El usuario sale siempre del token, nunca del body
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: 'No autenticado' });
      return;
    }

    const mission = await Mission.findById(id);
    if (!mission) {
      res.status(404).json({ error: 'Misión no encontrada' });
      return;
    }

    // Asignar XP, monedas y municipio (si el modelo Mission tiene municipality)
    const rewardResult = await grantRewardsToUser(
      userId,
      mission.xpReward || 0,
      mission.coinReward || 0,
      (mission as any).municipality
    );

    res.status(200).json({
      message: rewardResult.leveledUp
        ? `¡Misión completada y subiste al nivel ${rewardResult.newLevel}!`
        : '¡Misión completada con éxito!',
      reward: {
        xpAdded: rewardResult.xpAdded,
        coinsAdded: rewardResult.coinsAdded,
        leveledUp: rewardResult.leveledUp,
        previousLevel: rewardResult.previousLevel,
        newLevel: rewardResult.newLevel,
        currentXp: rewardResult.user.xp,
        nextLevelXp: rewardResult.nextLevelXp,
        totalCoins: rewardResult.user.coins,
        rankName: rewardResult.rankName,
      },
      imageUrl,
    });
  } catch (error) {
    console.error('Error al completar la misión:', error);
    res.status(500).json({ error: 'Error interno al procesar las recompensas de la misión' });
  }
};

// Actualizar una misión existente (Solo Admin)
export const updateMission = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const data = { ...req.body };

    // Si se quita el patrocinador, lo eliminamos del documento
    const updateQuery: Record<string, unknown> = { $set: data };
    if (data.sponsorId === '' || data.sponsorId === null) {
      delete data.sponsorId;
      updateQuery.$unset = { sponsorId: '' };
    }

    const updatedMission = await Mission.findByIdAndUpdate(id, updateQuery, {
      new: true,
      runValidators: true,
    }).populate('sponsorId', 'name');

    if (!updatedMission) {
      res.status(404).json({ error: 'Misión no encontrada' });
      return;
    }

    res.status(200).json(updatedMission);
  } catch (error) {
    console.error('Error actualizando misión:', error);
    res.status(400).json({ error: 'Error al actualizar la misión' });
  }
};

// Eliminar una misión (Solo Admin)
export const deleteMission = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const deletedMission = await Mission.findByIdAndDelete(id);

    if (!deletedMission) {
      res.status(404).json({ error: 'Misión no encontrada' });
      return;
    }

    res.status(200).json({ message: 'Misión eliminada correctamente', id });
  } catch (error) {
    console.error('Error eliminando misión:', error);
    res.status(500).json({ error: 'Error interno al eliminar la misión' });
  }
};