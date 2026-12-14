import type { Response } from 'express';
import type { AuthRequest } from '../middlewares/authMiddleware.js';
import mongoose from 'mongoose';
import Reward from '../models/Reward.js';
import Coupon from '../models/Coupon.js';
import Business from '../models/Business.js';
import User from '../models/User.js';

// Qué recompensas puede gestionar quien hace la petición:
// admin → todas ({}); business → solo las de su comercio; null → business sin comercio vinculado
const getBusinessScope = async (req: AuthRequest): Promise<{ businessId?: mongoose.Types.ObjectId } | null> => {
  if (req.user?.role === 'admin') return {};
  const user = await User.findById(req.user?.id).select('businessId');
  return user?.businessId ? { businessId: user.businessId } : null;
};

const NO_BUSINESS_MESSAGE = 'Tu cuenta no está vinculada a ningún comercio';

// 1. Crear una nueva recompensa (Tienda)
export const createReward = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const { title, description, costInCoins, stock, businessId, category } = req.body;

    if (!title?.trim() || !description?.trim() || costInCoins === undefined || stock === undefined) {
      res.status(400).json({ success: false, message: 'Faltan campos obligatorios (título, descripción, coste o stock)' });
      return;
    }

    const scope = await getBusinessScope(req);
    if (!scope) {
      res.status(403).json({ success: false, message: NO_BUSINESS_MESSAGE });
      return;
    }

    // Un comercio crea siempre en su negocio; un admin debe indicar cuál
    const targetBusinessId = scope.businessId ?? businessId;
    if (!targetBusinessId) {
      res.status(400).json({ success: false, message: 'Indica el comercio (businessId) de la recompensa' });
      return;
    }

    const newReward = await Reward.create({
      businessId: targetBusinessId,
      title: title.trim(),
      description: description.trim(),
      costInCoins: Number(costInCoins),
      stock: Number(stock),
      category: category || 'Gastronomía',
      isActive: true
    });

    res.status(201).json({
      success: true,
      message: 'Recompensa creada con éxito',
      data: newReward
    });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ success: false, message: 'Datos de la recompensa no válidos' });
      return;
    }
    console.error('Error en createReward:', error);
    res.status(500).json({ success: false, message: 'Error al crear la recompensa' });
  }
};

// 2. Obtener las recompensas (admin: todas; comercio: las suyas)
export const getAllRewardsAdmin = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const scope = await getBusinessScope(req);
    if (!scope) {
      res.status(403).json({ success: false, message: NO_BUSINESS_MESSAGE });
      return;
    }

    const rewards = await Reward.find(scope)
      .populate('businessId', 'name municipality')
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, data: rewards });
  } catch (error) {
    console.error('Error en getAllRewardsAdmin:', error);
    res.status(500).json({ success: false, message: 'Error al obtener recompensas' });
  }
};

// 3. Editar una recompensa existente
export const updateReward = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const id = req.params.id as string;

    const scope = await getBusinessScope(req);
    if (!scope) {
      res.status(403).json({ success: false, message: NO_BUSINESS_MESSAGE });
      return;
    }

    const { title, description, costInCoins, stock, isActive, category } = req.body;
    const updatedReward = await Reward.findOneAndUpdate(
      { _id: id, ...scope },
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
    console.error('Error en updateReward:', error);
    res.status(500).json({ success: false, message: 'Error al actualizar la recompensa' });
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

    const scope = await getBusinessScope(req);
    if (!scope) {
      res.status(403).json({ success: false, message: NO_BUSINESS_MESSAGE });
      return;
    }

    const coupon = await Coupon.findOne({ qrCode }).populate<{ rewardId: { businessId: mongoose.Types.ObjectId } }>('rewardId');

    if (!coupon) {
      res.status(404).json({ success: false, message: 'Cupón no válido o inexistente' });
      return;
    }

    const rewardBusinessId = coupon.rewardId.businessId;
    if (scope.businessId && !scope.businessId.equals(rewardBusinessId)) {
      res.status(403).json({ success: false, message: 'Este cupón no pertenece a tu comercio' });
      return;
    }

    const redeemed = await Coupon.findOneAndUpdate(
      { _id: coupon._id, status: 'Activo' },
      { status: 'Reclamado', redeemedAt: new Date() },
      { returnDocument: 'after' }
    ).populate('rewardId');

    if (!redeemed) {
      res.status(400).json({
        success: false,
        message: `El cupón ya no es válido. Estado actual: ${coupon.status === 'Activo' ? 'Reclamado' : coupon.status}`
      });
      return;
    }

    await Business.updateOne({ _id: rewardBusinessId }, { $inc: { totalScannedCoupons: 1 } });

    res.status(200).json({
      success: true,
      message: '¡Cupón validado y canjeado con éxito en el establecimiento!',
      data: redeemed
    });
  } catch (error) {
    console.error('Error en validateCoupon:', error);
    res.status(500).json({ success: false, message: 'Error al validar el cupón' });
  }
};

// 5. Estadísticas para BusinessDashboard (comercio: las suyas; admin: globales)
export const getBusinessStats = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const scope = await getBusinessScope(req);
    if (!scope) {
      res.status(403).json({ success: false, message: NO_BUSINESS_MESSAGE });
      return;
    }

    // Vista específica de un comercio
    if (scope.businessId) {
      const [business, rewards] = await Promise.all([
        Business.findById(scope.businessId).select('name cif municipality address totalScannedCoupons'),
        Reward.find({ businessId: scope.businessId }).select('_id isActive stock')
      ]);

      const rewardIds = rewards.map((r) => r._id);
      const [redeemedCoupons, activeCoupons] = await Promise.all([
        Coupon.countDocuments({ rewardId: { $in: rewardIds }, status: 'Reclamado' }),
        Coupon.countDocuments({ rewardId: { $in: rewardIds }, status: 'Activo' })
      ]);

      res.status(200).json({
        success: true,
        data: {
          business,
          totalRewards: rewards.length,
          activeRewards: rewards.filter((r) => r.isActive && r.stock > 0).length,
          redeemedCoupons,
          activeCoupons
        }
      });
      return;
    }

    // Vista global si accede un administrador
    const [totalRewards, activeRewards, redeemedCoupons, activeCoupons] = await Promise.all([
      Reward.countDocuments(),
      Reward.countDocuments({ isActive: true, stock: { $gt: 0 } }),
      Coupon.countDocuments({ status: 'Reclamado' }),
      Coupon.countDocuments({ status: 'Activo' })
    ]);

    res.status(200).json({
      success: true,
      data: {
        business: null,
        totalRewards,
        activeRewards,
        redeemedCoupons,
        activeCoupons
      }
    });
  } catch (error) {
    console.error('Error en getBusinessStats:', error);
    res.status(500).json({ success: false, message: 'Error al obtener estadísticas del comercio' });
  }
};

// 6. Listado de comercios (para selector en vista admin)
export const getAllBusinesses = async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const scope = await getBusinessScope(req);
    if (!scope) {
      res.status(403).json({ success: false, message: NO_BUSINESS_MESSAGE });
      return;
    }

    const filter = scope.businessId ? { _id: scope.businessId } : {};
    const businesses = await Business.find(filter)
      .select('_id name cif municipality address totalScannedCoupons')
      .sort({ name: 1 });

    res.status(200).json({ success: true, data: businesses });
  } catch (error) {
    console.error('Error en getAllBusinesses:', error);
    res.status(500).json({ success: false, message: 'Error al obtener el listado de comercios' });
  }
};

export const deleteReward = async (req: AuthRequest, res: Response) => {
  try {
    const { id } = req.params;
    const deleted = await Reward.findByIdAndDelete(id);
    if (!deleted) {
      return res.status(404).json({ success: false, message: 'Recompensa no encontrada' });
    }
    res.json({ success: true, message: 'Recompensa eliminada correctamente' });
  } catch (error) {
    console.error('Error al eliminar recompensa:', error);
    res.status(500).json({ success: false, message: 'Error al eliminar la recompensa' });
  }
};