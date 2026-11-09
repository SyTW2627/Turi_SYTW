import mongoose, { Schema, Document } from 'mongoose';

export interface IReward extends Document {
  businessId: mongoose.Types.ObjectId;
  title: string;
  description: string;
  costInCoins: number;
  stock: number;
  isActive: boolean;
  category: 'Gastronomía' | 'Ocio' | 'Merchandising';
}

const RewardSchema: Schema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  costInCoins: { type: Number, required: true },
  stock: { type: Number, required: true },
  isActive: { type: Boolean, default: true },
  category: { 
    type: String, 
    required: true,
    enum: ['Gastronomía', 'Ocio', 'Merchandising'] 
  }
}, { timestamps: true });

export default mongoose.model<IReward>('Reward', RewardSchema);