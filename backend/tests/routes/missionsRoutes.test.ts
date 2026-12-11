import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import { completeMission } from '../../src/controllers/missionsController.js';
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
app.post('/api/missions-unauth/:id/complete', completeMission);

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

describe('Ramas restantes y errores en missionsController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cubre 404, 401, $unset de sponsorId y errores de validación/BD', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => { });
    const adminCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'admin');
    const touristCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'tourist');
    const fakeId = new mongoose.Types.ObjectId().toString();

    // getMissions -> 500
    vi.spyOn(Mission, 'find').mockImplementationOnce(() => {
      throw new Error('DB error');
    });
    expect((await request(app).get('/api/missions').set('Cookie', touristCookie)).status).toBe(500);

    // getMissionById -> 404 y 500
    expect((await request(app).get(`/api/missions/${fakeId}`).set('Cookie', touristCookie)).status).toBe(404);
    vi.spyOn(Mission, 'findById').mockImplementationOnce(() => {
      throw new Error('DB error');
    });
    expect((await request(app).get(`/api/missions/${fakeId}`).set('Cookie', touristCookie)).status).toBe(500);

    // createMission -> 400 (fallo de validación)
    expect((await request(app).post('/api/missions').set('Cookie', adminCookie).send({})).status).toBe(400);

    // completeMission -> 401 (sin userId), 404 (no existe) y 500 (error BD)
    expect((await request(app).post(`/api/missions-unauth/${fakeId}/complete`).send({})).status).toBe(401);
    expect(
      (await request(app).post(`/api/missions/${fakeId}/complete`).set('Cookie', touristCookie).send({})).status
    ).toBe(404);
    vi.spyOn(Mission, 'findById').mockRejectedValueOnce(new Error('DB error'));
    expect(
      (await request(app).post(`/api/missions/${fakeId}/complete`).set('Cookie', touristCookie).send({})).status
    ).toBe(500);

    // updateMission -> $unset sponsorId (404 si no existe) y 400 (error BD)
    expect(
      (await request(app).put(`/api/missions/${fakeId}`).set('Cookie', adminCookie).send({ sponsorId: '' })).status
    ).toBe(404);
    vi.spyOn(Mission, 'findByIdAndUpdate').mockImplementationOnce(() => {
      throw new Error('DB error');
    });
    expect(
      (await request(app).put(`/api/missions/${fakeId}`).set('Cookie', adminCookie).send({ title: 'X' })).status
    ).toBe(400);

    // deleteMission -> 500
    vi.spyOn(Mission, 'findByIdAndDelete').mockRejectedValueOnce(new Error('DB error'));
    expect((await request(app).delete(`/api/missions/${fakeId}`).set('Cookie', adminCookie)).status).toBe(500);
  });

  it('getMissions excluye misiones completadas y getMissionById devuelve 200 si existe', async () => {
    const mission = await Mission.create({
      title: 'Teide',
      description: 'Subida al pico',
      category: 'Naturaleza',
      municipality: 'La Orotava',
      location: { type: 'Point', coordinates: [-16.64, 28.27] },
      validationRadiusMeters: 100,
      xpReward: 100,
      coinReward: 20,
    });
    const user = await User.create({
      username: 'completador',
      email: 'comp@test.com',
      passwordHash: 'hash',
      completedMissions: [mission._id],
    });
    const cookie = authCookie(user._id.toString(), 'tourist');

    // Línea 16: filtra las misiones ya completadas
    const listRes = await request(app).get('/api/missions').set('Cookie', cookie);
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(0);

    // Línea 40: getMissionById devuelve la misión existente
    const byIdRes = await request(app).get(`/api/missions/${mission._id}`).set('Cookie', cookie);
    expect(byIdRes.status).toBe(200);
    expect(byIdRes.body.title).toBe('Teide');
  });

  it('cubre createMission con sponsorId y completeMission con subida de nivel', async () => {
    const adminCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'admin');
    const user = await User.create({
      username: 'subidorNivel',
      email: 'nivel@test.com',
      passwordHash: 'hash',
      xp: 0,
      level: 1,
    });
    const touristCookie = authCookie(user._id.toString(), 'tourist');

    // Línea 52: crear misión con sponsorId presente
    const createRes = await request(app)
      .post('/api/missions')
      .set('Cookie', adminCookie)
      .send({
        title: 'Misión Patrocinada',
        description: 'Con patrocinador y mucha XP',
        category: 'Cultura',
        municipality: 'La Laguna',
        sponsorId: new mongoose.Types.ObjectId().toString(),
        location: { type: 'Point', coordinates: [-16.31, 28.48] },
        validationRadiusMeters: 100,
        xpReward: 600,
        coinReward: 50,
      });
    expect(createRes.status).toBe(201);

    // Línea 106: completar misión subiendo de nivel (600 XP >= 500 XP)
    const completeRes = await request(app)
      .post(`/api/missions/${createRes.body._id}/complete`)
      .set('Cookie', touristCookie)
      .send({ lat: 28.48, lng: -16.31 });
    expect(completeRes.status).toBe(200);
    expect(completeRes.body.reward.leveledUp).toBe(true);
    expect(completeRes.body.message).toContain('subiste al nivel');
  });
});