import mongoose, { Schema, Document } from 'mongoose';

export interface ICoupon extends Document {
  userId: mongoose.Types.ObjectId;
  rewardId: mongoose.Types.ObjectId;
  qrCode: string;
  status: 'Activo' | 'Reclamado' | 'Caducado';
  acquiredAt: Date;
  redeemedAt?: Date;
}

const CouponSchema: Schema = new Schema({
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  rewardId: { type: Schema.Types.ObjectId, ref: 'Reward', required: true },
  qrCode: { type: String, required: true, unique: true },
  status: { type: String, enum: ['Activo', 'Reclamado', 'Caducado'], default: 'Activo' },
  acquiredAt: { type: Date, default: Date.now },
  redeemedAt: { type: Date }
});

export default mongoose.model<ICoupon>('Coupon', CouponSchema);