import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Coupon from '../../src/models/Coupon.js';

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

describe('Modelo de Cupón', () => {
  it('Debe crear un cupón válido correctamente', async () => {
    const validCoupon = new Coupon({
      userId: new mongoose.Types.ObjectId(),
      rewardId: new mongoose.Types.ObjectId(),
      qrCode: 'QR123456',
      status: 'Activo',
      acquiredAt: new Date()
    });
    const savedCoupon = await validCoupon.save();

    expect(savedCoupon._id).toBeDefined();
    expect(savedCoupon.qrCode).toBe('QR123456');
    expect(savedCoupon.status).toBe('Activo');
  });

  it('Debe fallar si falta el código QR', async () => {
    const invalidCoupon = new Coupon({
      userId: new mongoose.Types.ObjectId(),
      rewardId: new mongoose.Types.ObjectId(),
      status: 'Activo',
      acquiredAt: new Date()
    });

    await expect(invalidCoupon.save()).rejects.toThrow();
  });
});