import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import userRoutes from '../../src/routes/userRoutes.js';
import User from '../../src/models/User.js';
import '../../src/models/Badge.js';
import '../helpers/auth.js';

const JWT_SECRET = process.env.JWT_SECRET as string;

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/users', userRoutes);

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

describe('GET /api/users/:id - Perfil de Usuario', () => {
  it('Debe devolver el perfil completo con cálculos y sin contraseña', async () => {
    await User.create({
      username: 'JugadorTop',
      email: 'top@test.com',
      passwordHash: 'hash1',
      xp: 2000,
    });

    const mainUser = await User.create({
      username: 'CanariaMid',
      email: 'canaria@test.com',
      passwordHash: 'secreto_super_oculto',
      xp: 1450,
      level: 7,
      consecutiveDays: 9,
      visitedMunicipalities: ['La Laguna', 'La Orotava', 'Garachico', 'Buenavista'],
    });

    const token = jwt.sign({ id: mainUser._id, role: mainUser.role || 'user' }, JWT_SECRET);

    const response = await request(app)
      .get(`/api/users/${mainUser._id}`)
      .set('Cookie', [`token=${token}`]);

    expect(response.status).toBe(200);
    expect(response.body.passwordHash).toBeUndefined();

    expect(response.body.username).toBe('CanariaMid');
    expect(response.body.islandRanking).toBe(2);
    expect(response.body.rankName).toBe('Chicharrero Pro');
    expect(response.body.nextLevelXp).toBe(2000);
  });

  it('Debe devolver 404 si el usuario no existe', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const token = jwt.sign({ id: fakeId, role: 'user' }, JWT_SECRET);

    const response = await request(app)
      .get(`/api/users/${fakeId}`)
      .set('Cookie', [`token=${token}`]);

    expect(response.status).toBe(404);
    expect(response.body.message).toBe('Usuario no encontrado');
  });
});

describe('GET /api/users/me - Perfil propio', () => {
  it('devuelve las monedas y el rol del usuario autenticado, sin contraseña', async () => {
    const me = await User.create({
      username: 'Ahorrador',
      email: 'ahorro@test.com',
      passwordHash: 'secreto',
      coins: 777,
    });
    const token = jwt.sign({ id: me._id, role: 'tourist' }, JWT_SECRET);

    const response = await request(app)
      .get('/api/users/me')
      .set('Cookie', [`token=${token}`]);

    expect(response.status).toBe(200);
    expect(response.body.coins).toBe(777);
    expect(response.body.role).toBe('tourist');
    expect(response.body.passwordHash).toBeUndefined();
  });

  it('devuelve 401 sin sesión', async () => {
    const response = await request(app).get('/api/users/me');

    expect(response.status).toBe(401);
  });
});

describe('PUT /api/users/me - Actualizar perfil propio', () => {
  it('actualiza username, email y avatarUrl correctamente', async () => {
    const me = await User.create({
      username: 'ViejoNombre',
      email: 'viejo@test.com',
      passwordHash: 'secreto',
    });
    const token = jwt.sign({ id: me._id, role: 'tourist' }, JWT_SECRET);

    const response = await request(app)
      .put('/api/users/me')
      .set('Cookie', [`token=${token}`])
      .send({
        username: 'NuevoNombre',
        email: 'nuevo@test.com',
        avatarUrl: 'data:image/png;base64,abc123',
      });

    expect(response.status).toBe(200);
    expect(response.body.username).toBe('NuevoNombre');
    expect(response.body.email).toBe('nuevo@test.com');
    expect(response.body.avatarUrl).toBe('data:image/png;base64,abc123');
  });

  it('no sobrescribe email ni username si llegan vacíos', async () => {
    const me = await User.create({
      username: 'NombreFijo',
      email: 'fijo@test.com',
      passwordHash: 'secreto',
    });
    const token = jwt.sign({ id: me._id, role: 'tourist' }, JWT_SECRET);

    const response = await request(app)
      .put('/api/users/me')
      .set('Cookie', [`token=${token}`])
      .send({ username: '', email: '', avatarUrl: 'data:image/png;base64,xyz' });

    expect(response.status).toBe(200);
    expect(response.body.username).toBe('NombreFijo');
    expect(response.body.email).toBe('fijo@test.com');
    expect(response.body.avatarUrl).toBe('data:image/png;base64,xyz');
  });

  it('devuelve 404 si el usuario no existe', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const token = jwt.sign({ id: fakeId, role: 'tourist' }, JWT_SECRET);

    const response = await request(app)
      .put('/api/users/me')
      .set('Cookie', [`token=${token}`])
      .send({ username: 'Fantasma' });

    expect(response.status).toBe(404);
  });

  it('devuelve 401 sin sesión', async () => {
    const response = await request(app).put('/api/users/me').send({ username: 'SinToken' });

    expect(response.status).toBe(401);
  });
});