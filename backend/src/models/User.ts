import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  username: string;
  email: string;
  passwordHash: string;
  xp: number;
  level: number;
  coins: number;
  consecutiveDays: number;
  visitedMunicipalities: string[];
  unlockedBadges: mongoose.Types.ObjectId[];
  avatarUrl?: string;
  createdAt: Date;
  updatedAt: Date;
  role: 'tourist' | 'admin' | 'business';
  businessId?: mongoose.Types.ObjectId;
  completedMissions: mongoose.Types.ObjectId[];
}

const UserSchema: Schema = new Schema({
  username: { type: String, required: true, unique: true },
  email: { type: String, required: true, unique: true },
  passwordHash: { type: String, required: true },
  xp: { type: Number, default: 0 },
  level: { type: Number, default: 1 },
  coins: { type: Number, default: 0 },
  consecutiveDays: { type: Number, default: 0 },
  visitedMunicipalities: { 
    type: [String],
    validate: [
      (val: string[]) => val.length <= 31, 
      'No se pueden registrar más de 31 municipios'
    ]
  },
  unlockedBadges: [{ 
    type: Schema.Types.ObjectId, 
    ref: 'Badge'
  }],
  avatarUrl: { type: String },
  role: {
    type: String,
    enum: ['tourist', 'admin', 'business'],
    default: 'tourist'
  },
  // Solo para usuarios con rol 'business': el comercio que gestionan
  businessId: { type: Schema.Types.ObjectId, ref: 'Business' },
  completedMissions: [{ type: Schema.Types.ObjectId, ref: 'Mission' }]
}, {
  timestamps: true,
  // El hash de la contraseña nunca debe salir en una respuesta JSON
  toJSON: {
    transform: (_doc, ret) => {
      // Devuelve una copia sin el hash (delete no está permitido sobre un campo obligatorio)
      const { passwordHash: _passwordHash, ...safeUser } = ret;
      return safeUser;
    }
  }
});

export default mongoose.model<IUser>('User', UserSchema);