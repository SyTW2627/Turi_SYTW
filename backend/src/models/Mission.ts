import mongoose, { Schema, Document } from 'mongoose';

export interface IMission extends Document {
    title: string;
    description: string;
    category: string;
    municipality: string;
    location: {
        type: 'Point';
        coordinates: number[];
    };
    validationRadiusMeters: number;
    xpReward: number;
    coinReward: number;
    sponsorId?: mongoose.Types.ObjectId;
}

const MissionSchema: Schema = new Schema({
    title: { type: String, required: true },
    description: { type: String, required: true },
    category: { type: String, required: true },
    municipality: { type: String, required: true },
    location: {
        type: { 
            type: String, 
            enum: ['Point'], 
            required: true 
        },
        coordinates: { 
            type: [Number], 
            required: true 
        }
    },
    validationRadiusMeters: { type: Number, required: true, default: 50 },
    xpReward: { type: Number, required: true },
    coinReward: { type: Number, required: true },
    sponsorId: { 
        type: Schema.Types.ObjectId, 
        ref: 'Business'
    }
}, { 
    timestamps: true 
});

MissionSchema.index({ location: '2dsphere' });

export default mongoose.model<IMission>('Mission', MissionSchema);