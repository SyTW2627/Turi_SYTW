import mongoose, { Schema, Document } from 'mongoose';

export interface IBusiness extends Document {
  name: string;
  cif: string;
  municipality: string;
  address: string;
  totalScannedCoupons: number;
}

const BusinessSchema: Schema = new Schema({
  name: { type: String, required: true },
  cif: { type: String, required: true, unique: true },
  municipality: { type: String, required: true },
  address: { type: String, required: true },
  totalScannedCoupons: { type: Number, default: 0 }
}, { timestamps: true });

export default mongoose.model<IBusiness>('Business', BusinessSchema);