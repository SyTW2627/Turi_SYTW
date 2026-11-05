import type { Request, Response } from 'express';
import Mission from '../models/Mission.js';
import '../models/Business.js';

// Obtener todas las misiones
export const getMissions = async (req: Request, res: Response): Promise<void> => {
  try {
    const missions = await Mission.find().populate('sponsorId', 'name'); // Trae el nombre del comercio si está patrocinada
    res.status(200).json(missions);
  } catch (error) {
    console.error("Error obteniendo misiones:", error);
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
    console.error("Error obteniendo la misión:", error);
    res.status(500).json({ error: 'Error al buscar la misión' });
  }
};