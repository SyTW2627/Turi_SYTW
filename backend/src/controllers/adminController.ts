import type { Response } from 'express';
import type { AuthRequest } from '../middlewares/authMiddleware.js';
import mongoose from 'mongoose';
import Reward from '../models/Reward.js';
import Coupon from '../models/Coupon.js';

// 1. Crear una nueva recompensa (Tienda)
export const createReward = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, description, costInCoins, stock, businessId, category } = req.body;

    if (!title || !costInCoins || stock === undefined) {
      res.status(400).json({ success: false, message: 'Faltan campos obligatorios' });
      return;
    }

    const newReward = await Reward.create({
      businessId: businessId || req.user?.id,
      title,
      description,
      costInCoins,
      stock,
      category: category || 'Gastronomía',
      isActive: true
    });

    res.status(201).json({
      success: true,
      message: 'Recompensa creada con éxito',
      data: newReward
    });
  } catch (error) {
    console.error('Error en createReward:', error);
    res.status(500).json({ success: false, message: 'Error al crear la recompensa', error });
  }
};

// 2. Obtener todas las recompensas (vista de admin)
export const getAllRewardsAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const rewards = await Reward.find().sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: rewards });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al obtener recompensas', error });
  }
};

// 3. Editar una recompensa existente
export const updateReward = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    // Solo estos campos se pueden editar (mismo patrón que createReward)
    const { title, description, costInCoins, stock, isActive, category } = req.body;
    const updatedReward = await Reward.findByIdAndUpdate(
      id,
      { title, description, costInCoins, stock, isActive, category },
      { returnDocument: 'after', runValidators: true }
    );

    if (!updatedReward) {
      res.status(404).json({ success: false, message: 'Recompensa no encontrada' });
      return;
    }

    res.status(200).json({
      success: true,
      message: 'Recompensa actualizada correctamente',
      data: updatedReward
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ success: false, message: 'Datos de la recompensa no válidos' });
      return;
    }
    res.status(500).json({ success: false, message: 'Error al actualizar la recompensa', error });
  }
};

// 4. Validar y canjear un cupón escaneado (Cambiar estado de 'Activo' a 'Reclamado')
export const validateCoupon = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { qrCode } = req.body;

    if (!qrCode) {
      res.status(400).json({ success: false, message: 'Se requiere el código QR del cupón' });
      return;
    }

    const coupon = await Coupon.findOne({ qrCode }).populate('rewardId');

    if (!coupon) {
      res.status(404).json({ success: false, message: 'Cupón no válido o inexistente' });
      return;
    }

    if (coupon.status !== 'Activo') {
      res.status(400).json({
        success: false,
        message: `El cupón ya no es válido. Estado actual: ${coupon.status}`
      });
      return;
    }

    // Marcar como usado/reclamado
    coupon.status = 'Reclamado';
    await coupon.save();

    res.status(200).json({
      success: true,
      message: '¡Cupón validado y canjeado con éxito en el establecimiento!',
      data: coupon
    });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error al validar el cupón', error });
  }
};