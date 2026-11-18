import type { Request, Response } from 'express';
import Mission from '../models/Mission.js';
import '../models/Business.js';

// Obtener todas las misiones
export const getMissions = async (req: Request, res: Response): Promise<void> => {
  try {
    const missions = await Mission.find().populate('sponsorId', 'name');
    res.status(200).json(missions);
  } catch (error) {
    console.error('Error obteniendo misiones:', error);
    res.status(500).json({ error: 'Error interno del servidor al obtener las misiones' });
  }
};

// Obtener una misión por su ID
export const getMissionById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const mission = await Mission.findById(id).populate('sponsorId', 'name');

    if (!mission) {
      res.status(404).json({ error: 'Misión no encontrada' });
      return;
    }

    res.status(200).json(mission);
  } catch (error) {
    console.error('Error obteniendo la misión:', error);
    res.status(500).json({ error: 'Error al buscar la misión' });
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