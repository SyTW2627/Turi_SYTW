import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { authCookie } from '../helpers/auth.js';
import socialRoutes from '../../src/routes/socialRoutes.js';
import Mission from '../../src/models/Mission.js';
import Publication from '../../src/models/Publication.js';
import User from '../../src/models/User.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/social', socialRoutes);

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

// Misión en [-16.5, 28.4] con radio de 50 m
const MISSION_LAT = 28.4;
const MISSION_LNG = -16.5;

const createMission = () =>
  Mission.create({
    title: 'Mirador de Humboldt',
    description: 'Visita el mirador',
    category: 'Naturaleza',
    municipality: 'La Orotava',
    location: { type: 'Point', coordinates: [MISSION_LNG, MISSION_LAT] },
    validationRadiusMeters: 50,
    xpReward: 100,
    coinReward: 20,
  });

const createUser = () =>
  User.create({ username: 'jugador', email: 'jugador@test.com', passwordHash: 'hash' });

const publish = (userId: string, body: Record<string, unknown>) =>
  request(app)
    .post('/api/social/publications')
    .set('Cookie', authCookie(userId, 'tourist'))
    .send({ descriptionPub: 'Vistas brutales', imageUrl: 'https://img.test/foto.jpg', ...body });

describe('POST /api/social/publications', () => {
  it('devuelve 400 si no se envían coordenadas', async () => {
    const mission = await createMission();
    const user = await createUser();

    const res = await publish(user._id.toString(), { missionId: mission._id.toString() });

    expect(res.status).toBe(400);
    expect(await Publication.countDocuments()).toBe(0);
    expect((await User.findById(user._id))?.xp).toBe(0);
  });

  it('devuelve 403 si el jugador está fuera del radio de la misión', async () => {
    const mission = await createMission();
    const user = await createUser();

    // ~1 km al norte de la misión
    const res = await publish(user._id.toString(), {
      missionId: mission._id.toString(),
      lat: MISSION_LAT + 0.01,
      lng: MISSION_LNG,
    });

    expect(res.status).toBe(403);
    expect(await Publication.countDocuments()).toBe(0);
    expect((await User.findById(user._id))?.xp).toBe(0);
  });

  it('publica y da la recompensa si el jugador está dentro del radio', async () => {
    const mission = await createMission();
    const user = await createUser();

    const res = await publish(user._id.toString(), {
      missionId: mission._id.toString(),
      lat: MISSION_LAT,
      lng: MISSION_LNG,
    });

    expect(res.status).toBe(201);
    const updated = await User.findById(user._id);
    expect(updated?.xp).toBe(100);
    expect(updated?.coins).toBe(20);
    expect(updated?.completedMissions.map(String)).toContain(mission._id.toString());
  });

  it('devuelve 409 si la misión ya estaba completada y no repite la recompensa', async () => {
    const mission = await createMission();
    const user = await createUser();
    const body = { missionId: mission._id.toString(), lat: MISSION_LAT, lng: MISSION_LNG };

    await publish(user._id.toString(), body);
    const res = await publish(user._id.toString(), body);

    expect(res.status).toBe(409);
    expect(await Publication.countDocuments()).toBe(1);
    expect((await User.findById(user._id))?.xp).toBe(100);
  });

  it('solo da una recompensa aunque lleguen dos peticiones a la vez', async () => {
    const mission = await createMission();
    const user = await createUser();
    const body = { missionId: mission._id.toString(), lat: MISSION_LAT, lng: MISSION_LNG };

    const responses = await Promise.all([
      publish(user._id.toString(), body),
      publish(user._id.toString(), body),
    ]);

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await User.findById(user._id))?.xp).toBe(100);
  });
});

describe('GET /api/social/feed', () => {
  it('devuelve primero la publicación completada más recientemente', async () => {
    const mission = await createMission();
    const user = await createUser();
    const base = { userId: user._id, missionId: mission._id, imageUrl: 'x', validationCoords: { type: 'Point' as const, coordinates: [MISSION_LNG, MISSION_LAT] } };

    // Se insertan en orden cronológico: la antigua primero
    await Publication.create({ ...base, descriptionPub: 'antigua', completedAt: new Date('2026-01-01') });
    await Publication.create({ ...base, descriptionPub: 'reciente', completedAt: new Date('2026-06-01') });

    const res = await request(app)
      .get('/api/social/feed')
      .set('Cookie', authCookie(user._id.toString(), 'tourist'));

    expect(res.status).toBe(200);
    expect(res.body.data.map((p: { descriptionPub: string }) => p.descriptionPub)).toEqual(['reciente', 'antigua']);
  });
});
