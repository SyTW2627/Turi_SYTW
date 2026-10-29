import mongoose, { Schema, Document } from 'mongoose';

export interface IPublication extends Document {
    userId: mongoose.Types.ObjectId;
    missionId: mongoose.Types.ObjectId;
    imageUrl: string;
    descriptionPub?: string;
    validationCoords: { type: 'Point', coordinates: number[] };
    likes: mongoose.Types.ObjectId[];
    completedAt: Date;
}

const PublicationSchema: Schema = new Schema({
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    missionId: { type: Schema.Types.ObjectId, ref: 'Mission', required: true },
    imageUrl: { type: String, required: true },
    descriptionPub: { type: String },
    validationCoords: {
        type: { type: String, enum: ['Point'], required: true },
        coordinates: { type: [Number], required: true }
    },
    likes: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    completedAt: { type: Date, default: Date.now }
});

export default mongoose.model<IPublication>('Publication', PublicationSchema);