import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { authCookie } from '../helpers/auth.js';
import adminRoutes from '../../src/routes/adminRoutes.js';
import Reward from '../../src/models/Reward.js';
import Business from '../../src/models/Business.js';
import Coupon from '../../src/models/Coupon.js';
import User from '../../src/models/User.js';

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

let businessCounter = 0;
const createBusiness = () => {
  businessCounter += 1;
  return Business.create({
    name: `Comercio ${businessCounter}`,
    cif: `B0000000${businessCounter}`,
    municipality: 'La Orotava',
    address: 'Calle Real 1',
  });
};

/** Crea un usuario 'business' vinculado a un comercio nuevo y devuelve ambos y su cookie. */
const createBusinessOwner = async () => {
  const business = await createBusiness();
  const owner = await User.create({
    username: `dueno${business._id}`,
    email: `dueno${business._id}@test.com`,
    passwordHash: 'hash',
    role: 'business',
    businessId: business._id,
  });
  return { business, owner, cookie: authCookie(owner._id.toString(), 'business') };
};

const createReward = (businessId: mongoose.Types.ObjectId, title = 'Barraquito gratis') =>
  Reward.create({
    businessId,
    title,
    description: 'Un barraquito',
    costInCoins: 50,
    stock: 10,
    category: 'Gastronomía',
  });

const createCoupon = (rewardId: mongoose.Types.ObjectId, qrCode = 'qr-123') =>
  Coupon.create({ userId: new mongoose.Types.ObjectId(), rewardId, qrCode });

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

  it('devuelve 403 a un comercio sin negocio vinculado', async () => {
    const res = await request(app)
      .get('/api/admin/rewards')
      .set('Cookie', authCookie(someUserId(), 'business'));

    expect(res.status).toBe(403);
  });
});

describe('GET /api/admin/rewards', () => {
  it('un comercio solo ve sus propias recompensas', async () => {
    const { business, cookie } = await createBusinessOwner();
    const other = await createBusiness();
    await createReward(business._id, 'Mía');
    await createReward(other._id, 'Ajena');

    const res = await request(app).get('/api/admin/rewards').set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.data.map((r: { title: string }) => r.title)).toEqual(['Mía']);
  });

  it('un admin ve todas las recompensas', async () => {
    await createReward((await createBusiness())._id);
    await createReward((await createBusiness())._id);

    const res = await request(app)
      .get('/api/admin/rewards')
      .set('Cookie', authCookie(someUserId(), 'admin'));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });
});

describe('POST /api/admin/rewards', () => {
  const newReward = { title: 'Quesillo', description: 'Postre', costInCoins: 30, stock: 5 };

  it('un comercio crea la recompensa en su negocio aunque envíe otro businessId', async () => {
    const { business, cookie } = await createBusinessOwner();

    const res = await request(app)
      .post('/api/admin/rewards')
      .set('Cookie', cookie)
      .send({ ...newReward, businessId: new mongoose.Types.ObjectId().toString() });

    expect(res.status).toBe(201);
    expect(res.body.data.businessId).toBe(business._id.toString());
  });

  it('un admin debe indicar el comercio', async () => {
    const res = await request(app)
      .post('/api/admin/rewards')
      .set('Cookie', authCookie(someUserId(), 'admin'))
      .send(newReward);

    expect(res.status).toBe(400);
    expect(await Reward.countDocuments()).toBe(0);
  });
});

describe('PUT /api/admin/rewards/:id', () => {
  it('solo actualiza los campos permitidos', async () => {
    const { business, cookie } = await createBusinessOwner();
    const reward = await createReward(business._id);

    const res = await request(app)
      .put(`/api/admin/rewards/${reward._id}`)
      .set('Cookie', cookie)
      .send({ title: 'Barraquito doble', businessId: new mongoose.Types.ObjectId().toString() });

    expect(res.status).toBe(200);
    const updated = await Reward.findById(reward._id);
    expect(updated?.title).toBe('Barraquito doble');
    expect(updated?.businessId.toString()).toBe(business._id.toString());
    // Los campos no enviados no se borran
    expect(updated?.description).toBe('Un barraquito');
  });

  it('un comercio no puede editar recompensas de otro comercio', async () => {
    const { cookie } = await createBusinessOwner();
    const other = await createBusiness();
    const reward = await createReward(other._id);

    const res = await request(app)
      .put(`/api/admin/rewards/${reward._id}`)
      .set('Cookie', cookie)
      .send({ title: 'Robada' });

    expect(res.status).toBe(404);
    expect((await Reward.findById(reward._id))?.title).toBe('Barraquito gratis');
  });

  it('rechaza valores que no cumplen el esquema', async () => {
    const reward = await createReward((await createBusiness())._id);

    const res = await request(app)
      .put(`/api/admin/rewards/${reward._id}`)
      .set('Cookie', authCookie(someUserId(), 'admin'))
      .send({ category: 'NoExiste' });

    expect(res.status).toBe(400);
    expect(res.body).not.toHaveProperty('error');
    expect((await Reward.findById(reward._id))?.category).toBe('Gastronomía');
  });
});

describe('POST /api/admin/coupons/validate', () => {
  it('canjea un cupón de su comercio, guarda redeemedAt y suma un escaneo', async () => {
    const { business, cookie } = await createBusinessOwner();
    const coupon = await createCoupon((await createReward(business._id))._id);

    const res = await request(app)
      .post('/api/admin/coupons/validate')
      .set('Cookie', cookie)
      .send({ qrCode: coupon.qrCode });

    expect(res.status).toBe(200);
    const redeemed = await Coupon.findById(coupon._id);
    expect(redeemed?.status).toBe('Reclamado');
    expect(redeemed?.redeemedAt).toBeInstanceOf(Date);
    expect((await Business.findById(business._id))?.totalScannedCoupons).toBe(1);
  });

  it('no permite canjear cupones de otro comercio', async () => {
    const { cookie } = await createBusinessOwner();
    const other = await createBusiness();
    const coupon = await createCoupon((await createReward(other._id))._id);

    const res = await request(app)
      .post('/api/admin/coupons/validate')
      .set('Cookie', cookie)
      .send({ qrCode: coupon.qrCode });

    expect(res.status).toBe(403);
    expect((await Coupon.findById(coupon._id))?.status).toBe('Activo');
  });

  it('dos escaneos simultáneos del mismo cupón solo lo canjean una vez', async () => {
    const { business, cookie } = await createBusinessOwner();
    const coupon = await createCoupon((await createReward(business._id))._id);
    const scan = () =>
      request(app).post('/api/admin/coupons/validate').set('Cookie', cookie).send({ qrCode: coupon.qrCode });

    const responses = await Promise.all([scan(), scan()]);

    expect(responses.map((r) => r.status).sort()).toEqual([200, 400]);
    expect((await Business.findById(business._id))?.totalScannedCoupons).toBe(1);
  });
});

describe('DELETE /api/admin/rewards/:id', () => {
  it('elimina una recompensa existente y la borra de la base de datos', async () => {
    const { business, cookie } = await createBusinessOwner();
    const reward = await createReward(business._id);

    const res = await request(app)
      .delete(`/api/admin/rewards/${reward._id}`)
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(await Reward.findById(reward._id)).toBeNull();
  });

  it('devuelve 404 si la recompensa no existe', async () => {
    const fakeId = new mongoose.Types.ObjectId();

    const res = await request(app)
      .delete(`/api/admin/rewards/${fakeId}`)
      .set('Cookie', authCookie(someUserId(), 'admin'));

    expect(res.status).toBe(404);
  });
});

describe('GET /api/admin/businesses y /api/admin/business/stats', () => {
  it('devuelve la lista de comercios para un admin', async () => {
    await createBusiness();
    await createBusiness();

    const res = await request(app)
      .get('/api/admin/businesses')
      .set('Cookie', authCookie(someUserId(), 'admin'));

    expect(res.status).toBe(200);
    expect(res.body.data).toHaveLength(2);
  });

  it('devuelve las estadísticas del comercio autenticado', async () => {
    const { business, cookie } = await createBusinessOwner();
    await createReward(business._id);

    const res = await request(app)
      .get('/api/admin/business/stats')
      .set('Cookie', cookie);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });
});