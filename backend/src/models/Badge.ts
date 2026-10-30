import mongoose, { Schema, Document } from 'mongoose';

export interface IBadge extends Document {
  name: string;
  description: string;
  iconUrl: string;
  conditionType: string;
  conditionValue: number;
}

const BadgeSchema: Schema = new Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  iconUrl: { type: String, required: true },
  conditionType: { type: String, required: true },
  conditionValue: { type: Number, required: true }
});

export default mongoose.model<IBadge>('Badge', BadgeSchema);