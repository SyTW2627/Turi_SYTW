import type { Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import User from '../models/User.js';
import Reward from '../models/Reward.js';
import Coupon from '../models/Coupon.js';
import Transaction from '../models/Transaction.js';
import type { AuthRequest } from '../middlewares/authMiddleware.js'; // <-- Importamos tu interfaz

export const redeemReward = async (req: AuthRequest, res: Response): Promise<Response | void> => {
  try {
    // req.user.id viene directamente asignado por tu mockAuthenticate
    const userId = req.user?.id;
    const { rewardId } = req.body;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }

    // 1. Obtener la recompensa para verificar stock y coste
    const reward = await Reward.findById(rewardId);
    if (!reward || !reward.isActive || reward.stock <= 0) {
      return res.status(400).json({ success: false, message: 'Recompensa no disponible o agotada' });
    }

    // 2. Operación Atómica: Descontar monedas SOLO SI el usuario tiene saldo >= costInCoins
    const updatedUser = await User.findOneAndUpdate(
      { _id: userId, coins: { $gte: reward.costInCoins } },
      { $inc: { coins: -reward.costInCoins } },
      { new: true }
    );

    if (!updatedUser) {
      return res.status(400).json({ success: false, message: 'Saldo de monedas insuficiente' });
    }

    // 3. Descontar stock de la recompensa atómicamente
    await Reward.updateOne(
      { _id: rewardId, stock: { $gt: 0 } },
      { $inc: { stock: -1 } }
    );

    // 4. Crear el cupón usando tu modelo oficial 'Coupon'
    const newCoupon = await Coupon.create({
      userId,
      rewardId,
      qrCode: uuidv4(),
      status: 'Activo', // Usando tu enum en español ('Activo' | 'Reclamado' | 'Caducado')
      acquiredAt: new Date()
    });

    await Transaction.create({
      userId,
      amount: reward.costInCoins,
      type: 'Compra',
      referenceId: rewardId
    });

    return res.status(200).json({
      success: true,
      message: 'Canje exitoso',
      data: {
        newBalance: updatedUser.coins,
        coupon: newCoupon
      }
    });
  } catch (error) {
    console.error('Error al canjear recompensa:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor' });
  }
};

export const getMyCoupons = async (req: AuthRequest, res: Response): Promise<Response | void> => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'No autenticado' });
    }

    // Buscar cupones del usuario en la colección 'Coupon'
    const coupons = await Coupon.find({ userId })
      .populate({
        path: 'rewardId',
        select: 'title description costInCoins businessId',
        populate: {
          path: 'businessId',
          select: 'name municipality'
        }
      })
      .sort({ acquiredAt: -1 });

    return res.status(200).json({ success: true, data: coupons });
  } catch (error) {
    console.error('Error al obtener el monedero:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor' });
  }
};

export const getRewards = async (req: AuthRequest, res: Response): Promise<Response | void> => {
  try {
    const rewards = await Reward.find({ isActive: true, stock: { $gt: 0 } })
      .populate('businessId', 'name municipality')
      .sort({ costInCoins: 1 });

    return res.status(200).json({ success: true, data: rewards });
  } catch (error) {
    console.error('Error al obtener recompensas:', error);
    return res.status(500).json({ success: false, message: 'Error interno del servidor' });
  }
};