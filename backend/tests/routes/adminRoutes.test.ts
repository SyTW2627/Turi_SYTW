import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { authCookie } from '../helpers/auth.js';
import adminRoutes from '../../src/routes/adminRoutes.js';
import Reward from '../../src/models/Reward.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/admin', adminRoutes);

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await mongoose.connection.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

const someUserId = () => new mongoose.Types.ObjectId().toString();

const createReward = (businessId = new mongoose.Types.ObjectId()) =>
  Reward.create({
    businessId,
    title: 'Barraquito gratis',
    description: 'Un barraquito',
    costInCoins: 50,
    stock: 10,
    category: 'Gastronomía',
  });

describe('Control de acceso en /api/admin', () => {
  it('devuelve 403 a un turista', async () => {
    const res = await request(app)
      .get('/api/admin/rewards')
      .set('Cookie', authCookie(someUserId(), 'tourist'));

    expect(res.status).toBe(403);
  });

  it('devuelve 403 a un turista que intenta validar un cupón', async () => {
    const res = await request(app)
      .post('/api/admin/coupons/validate')
      .set('Cookie', authCookie(someUserId(), 'tourist'))
      .send({ qrCode: 'cualquiera' });

    expect(res.status).toBe(403);
  });

  it.each(['business', 'admin'])('permite el acceso al rol %s', async (role) => {
    const res = await request(app)
      .get('/api/admin/rewards')
      .set('Cookie', authCookie(someUserId(), role));

    expect(res.status).toBe(200);
  });
});

describe('PUT /api/admin/rewards/:id', () => {
  it('solo actualiza los campos permitidos', async () => {
    const originalBusinessId = new mongoose.Types.ObjectId();
    const reward = await createReward(originalBusinessId);

    const res = await request(app)
      .put(`/api/admin/rewards/${reward._id}`)
      .set('Cookie', authCookie(someUserId(), 'business'))
      .send({ title: 'Barraquito doble', businessId: new mongoose.Types.ObjectId().toString() });

    expect(res.status).toBe(200);
    const updated = await Reward.findById(reward._id);
    expect(updated?.title).toBe('Barraquito doble');
    expect(updated?.businessId.toString()).toBe(originalBusinessId.toString());
    // Los campos no enviados no se borran
    expect(updated?.description).toBe('Un barraquito');
  });

  it('rechaza valores que no cumplen el esquema', async () => {
    const reward = await createReward();

    const res = await request(app)
      .put(`/api/admin/rewards/${reward._id}`)
      .set('Cookie', authCookie(someUserId(), 'admin'))
      .send({ category: 'NoExiste' });

    expect(res.status).toBe(400);
    expect(res.body).not.toHaveProperty('error');
    expect((await Reward.findById(reward._id))?.category).toBe('Gastronomía');
  });
});
