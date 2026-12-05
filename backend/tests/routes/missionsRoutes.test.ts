import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { authCookie } from '../helpers/auth.js';
import missionsRoutes from '../../src/routes/missionsRoutes.js';
import Mission from '../../src/models/Mission.js';
import User from '../../src/models/User.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/missions', missionsRoutes);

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

const createMission = () =>
  Mission.create({
    title: 'Mirador de Humboldt',
    description: 'Visita el mirador',
    category: 'Naturaleza',
    municipality: 'La Orotava',
    location: { type: 'Point', coordinates: [-16.5, 28.4] },
    xpReward: 100,
    coinReward: 20,
  });

// Coordenadas exactas de la misión de prueba (radio por defecto: 50 m)
const AT_MISSION = { lat: 28.4, lng: -16.5 };

const createUser = (username: string) =>
  User.create({ username, email: `${username}@test.com`, passwordHash: 'hash' });

describe('POST /api/missions/:id/complete', () => {
  it('devuelve 401 si no hay sesión', async () => {
    const mission = await createMission();
    const victim = await createUser('victima');

    const res = await request(app)
      .post(`/api/missions/${mission._id}/complete`)
      .send({ userId: victim._id.toString() });

    expect(res.status).toBe(401);
    const unchanged = await User.findById(victim._id);
    expect(unchanged?.xp).toBe(0);
    expect(unchanged?.coins).toBe(0);
  });

  it('da la recompensa al usuario autenticado e ignora el userId del body', async () => {
    const mission = await createMission();
    const player = await createUser('jugador');
    const other = await createUser('otro');

    const res = await request(app)
      .post(`/api/missions/${mission._id}/complete`)
      .set('Cookie', authCookie(player._id.toString(), 'tourist'))
      .send({ userId: other._id.toString(), ...AT_MISSION });

    expect(res.status).toBe(200);
    expect((await User.findById(player._id))?.xp).toBe(100);
    expect((await User.findById(player._id))?.coins).toBe(20);
    expect((await User.findById(other._id))?.xp).toBe(0);
  });

  it('devuelve 400 sin coordenadas y 403 fuera del radio', async () => {
    const mission = await createMission();
    const player = await createUser('jugador');
    const cookie = authCookie(player._id.toString(), 'tourist');

    const noCoords = await request(app).post(`/api/missions/${mission._id}/complete`).set('Cookie', cookie).send({});
    const farAway = await request(app)
      .post(`/api/missions/${mission._id}/complete`)
      .set('Cookie', cookie)
      .send({ lat: AT_MISSION.lat + 0.01, lng: AT_MISSION.lng });

    expect(noCoords.status).toBe(400);
    expect(farAway.status).toBe(403);
    expect((await User.findById(player._id))?.xp).toBe(0);
  });

  it('devuelve 409 si se intenta completar la misma misión dos veces', async () => {
    const mission = await createMission();
    const player = await createUser('jugador');
    const cookie = authCookie(player._id.toString(), 'tourist');
    const complete = () =>
      request(app).post(`/api/missions/${mission._id}/complete`).set('Cookie', cookie).send(AT_MISSION);

    await complete();
    const res = await complete();

    expect(res.status).toBe(409);
    expect((await User.findById(player._id))?.xp).toBe(100);
  });
});
