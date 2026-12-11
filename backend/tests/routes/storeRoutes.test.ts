import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { authCookie } from '../helpers/auth.js';
import storeRoutes from '../../src/routes/storeRoutes.js';
import Reward from '../../src/models/Reward.js';
import Coupon from '../../src/models/Coupon.js';
import User from '../../src/models/User.js';
import '../../src/models/Business.js';
import { redeemReward, getMyCoupons } from '../../src/controllers/storeController.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/store', storeRoutes);
app.post('/api/store-unauth/redeem', redeemReward);
app.get('/api/store-unauth/my-coupons', getMyCoupons);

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

const createReward = (stock: number) =>
  Reward.create({
    businessId: new mongoose.Types.ObjectId(),
    title: 'Barraquito gratis',
    description: 'Un barraquito',
    costInCoins: 50,
    stock,
    category: 'Gastronomía',
  });

const createUser = (username: string, coins: number) =>
  User.create({ username, email: `${username}@test.com`, passwordHash: 'hash', coins });

const redeem = (userId: string, rewardId: string) =>
  request(app)
    .post('/api/store/redeem')
    .set('Cookie', authCookie(userId, 'tourist'))
    .send({ rewardId });

describe('POST /api/store/redeem', () => {
  it('canjea, cobra las monedas, resta stock y crea el cupón', async () => {
    const reward = await createReward(3);
    const user = await createUser('cliente', 100);

    const res = await redeem(user._id.toString(), reward._id.toString());

    expect(res.status).toBe(200);
    expect((await User.findById(user._id))?.coins).toBe(50);
    expect((await Reward.findById(reward._id))?.stock).toBe(2);
    expect(await Coupon.countDocuments({ userId: user._id })).toBe(1);
  });

  it('sin saldo suficiente no cobra ni consume stock', async () => {
    const reward = await createReward(3);
    const user = await createUser('pobre', 10);

    const res = await redeem(user._id.toString(), reward._id.toString());

    expect(res.status).toBe(400);
    expect((await User.findById(user._id))?.coins).toBe(10);
    expect((await Reward.findById(reward._id))?.stock).toBe(3);
    expect(await Coupon.countDocuments()).toBe(0);
  });

  it('con la última unidad y dos canjes a la vez, solo cobra al que se la lleva', async () => {
    const reward = await createReward(1);
    const ana = await createUser('ana', 100);
    const beto = await createUser('beto', 100);

    const responses = await Promise.all([
      redeem(ana._id.toString(), reward._id.toString()),
      redeem(beto._id.toString(), reward._id.toString()),
    ]);

    expect(responses.map((r) => r.status).sort()).toEqual([200, 400]);
    const coins = [(await User.findById(ana._id))?.coins, (await User.findById(beto._id))?.coins];
    expect(coins.sort()).toEqual([100, 50]);
    expect((await Reward.findById(reward._id))?.stock).toBe(0);
    expect(await Coupon.countDocuments()).toBe(1);
  });
});

describe('POST /api/store/rewards', () => {
  it('devuelve el catálogo de recompensas disponibles', async () => {
    await createReward(5);
    await createReward(0);
    const user = await createUser('explorador', 100);

    const res = await request(app)
      .post('/api/store/rewards')
      .set('Cookie', authCookie(user._id.toString(), 'tourist'))
      .send({});

    expect(res.status).toBe(200);
    const list = Array.isArray(res.body) ? res.body : res.body.data;
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBeGreaterThanOrEqual(1);
  });
});

describe('GET /api/store/my-coupons', () => {
  it('devuelve los cupones del usuario autenticado', async () => {
    const reward = await createReward(3);
    const user = await createUser('comprador', 100);
    await redeem(user._id.toString(), reward._id.toString());

    const res = await request(app)
      .get('/api/store/my-coupons')
      .set('Cookie', authCookie(user._id.toString(), 'tourist'));

    expect(res.status).toBe(200);
    const coupons = Array.isArray(res.body) ? res.body : res.body.data;
    expect(coupons).toHaveLength(1);
  });

  it('devuelve una lista vacía si el usuario no tiene cupones', async () => {
    const user = await createUser('nuevo', 100);

    const res = await request(app)
      .get('/api/store/my-coupons')
      .set('Cookie', authCookie(user._id.toString(), 'tourist'));

    expect(res.status).toBe(200);
    const coupons = Array.isArray(res.body) ? res.body : res.body.data;
    expect(coupons).toHaveLength(0);
  });
});

describe('Ramas restantes y errores 500 en storeController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('devuelve 401 si req.user no tiene id en redeemReward y getMyCoupons', async () => {
    const redeemRes = await request(app).post('/api/store-unauth/redeem').send({ rewardId: '123' });
    expect(redeemRes.status).toBe(401);

    const couponsRes = await request(app).get('/api/store-unauth/my-coupons');
    expect(couponsRes.status).toBe(401);
  });

  it('devuelve 500 en redeemReward, getMyCoupons y getRewards si falla la base de datos', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => { });
    const userId = new mongoose.Types.ObjectId().toString();
    const cookie = authCookie(userId, 'tourist');

    vi.spyOn(Reward, 'findOneAndUpdate').mockRejectedValueOnce(new Error('DB error'));
    const redeemRes = await request(app)
      .post('/api/store/redeem')
      .set('Cookie', cookie)
      .send({ rewardId: new mongoose.Types.ObjectId().toString() });
    expect(redeemRes.status).toBe(500);

    vi.spyOn(Coupon, 'find').mockImplementationOnce(() => {
      throw new Error('DB error');
    });
    const couponsRes = await request(app).get('/api/store/my-coupons').set('Cookie', cookie);
    expect(couponsRes.status).toBe(500);

    vi.spyOn(Reward, 'find').mockImplementationOnce(() => {
      throw new Error('DB error');
    });
    const rewardsRes = await request(app).post('/api/store/rewards').set('Cookie', cookie).send({});
    expect(rewardsRes.status).toBe(500);
  });
});