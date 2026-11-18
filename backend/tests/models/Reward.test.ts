/**
 * const RewardSchema: Schema = new Schema({
  businessId: { type: Schema.Types.ObjectId, ref: 'Business', required: true },
  title: { type: String, required: true },
  description: { type: String, required: true },
  costInCoins: { type: Number, required: true },
  stock: { type: Number, required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Reward from '../../src/models/Reward.js';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterEach(async () => {
  await mongoose.connection.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Modelo de Recompensa', () => {
  it('Debe crear una recompensa válida correctamente', async () => {
    const validReward = new Reward({
      businessId: new mongoose.Types.ObjectId(),
      title: 'Recompensa de prueba',
      description: 'Descripción de la recompensa de prueba',
      category: 'Gastronomía', // Usa un valor válido si category tiene enum en Reward.ts
      costInCoins: 100,
      stock: 10,
      isActive: true
    });
    const savedReward = await validReward.save();

    expect(savedReward._id).toBeDefined();
    expect(savedReward.title).toBe('Recompensa de prueba');
    expect(savedReward.costInCoins).toBe(100);
  });

  it('Debe fallar si falta el título de la recompensa', async () => {
    const invalidReward = new Reward({
      businessId: new mongoose.Types.ObjectId(),
      description: 'Descripción de la recompensa de prueba',
      category: 'Gastronomía',
      costInCoins: 100,
      stock: 10,
      isActive: true
    });

    await expect(invalidReward.save()).rejects.toThrow();
  });
});