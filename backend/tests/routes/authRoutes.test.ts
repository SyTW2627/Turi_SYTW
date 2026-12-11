import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import '../helpers/auth.js';
import authRoutes from '../../src/routes/authRoutes.js';
import User from '../../src/models/User.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/auth', authRoutes);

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

const credentials = { username: 'guanche', email: 'guanche@test.com', password: 'Secreta123' };

describe('/api/auth no expone el hash de la contraseña', () => {
  it('register no devuelve passwordHash', async () => {
    const res = await request(app).post('/api/auth/register').send(credentials);

    expect(res.status).toBe(200);
    expect(res.body.user.username).toBe('guanche');
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });

  it('login no devuelve passwordHash', async () => {
    await request(app).post('/api/auth/register').send(credentials);

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: credentials.email, password: credentials.password });

    expect(res.status).toBe(200);
    expect(res.body.user.role).toBe('tourist');
    expect(res.body.user).not.toHaveProperty('passwordHash');
  });
});

describe('Validaciones de registro, login y logout en /api/auth', () => {
  it('POST /register devuelve 400 si el email o el username ya existen', async () => {
    await request(app).post('/api/auth/register').send({
      username: 'usuario1',
      email: 'uno@test.com',
      password: 'Password123!',
    });

    const dupEmail = await request(app).post('/api/auth/register').send({
      username: 'usuario2',
      email: 'uno@test.com',
      password: 'Password123!',
    });
    expect(dupEmail.status).toBe(400);

    const dupUser = await request(app).post('/api/auth/register').send({
      username: 'usuario1',
      email: 'dos@test.com',
      password: 'Password123!',
    });
    expect(dupUser.status).toBe(400);
  });

  it('POST /login devuelve 400 con email inexistente o contraseña incorrecta', async () => {
    await request(app).post('/api/auth/register').send({
      username: 'loginuser',
      email: 'login@test.com',
      password: 'Password123!',
    });

    const noUser = await request(app).post('/api/auth/login').send({
      email: 'noexiste@test.com',
      password: 'Password123!',
    });
    expect(noUser.status).toBe(400);

    const wrongPass = await request(app).post('/api/auth/login').send({
      email: 'login@test.com',
      password: 'otraPassword',
    });
    expect(wrongPass.status).toBe(400);
  });

  it('POST /logout cierra sesión y limpia la cookie token', async () => {
    const res = await request(app).post('/api/auth/logout');

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.headers['set-cookie']?.[0]).toContain('token=;');
  });
});

describe('Errores 500 en /api/auth (bloques catch)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('devuelve 500 en /register y /login si falla la base de datos', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => { });

    // registerUser -> 500
    vi.spyOn(User, 'findOne').mockRejectedValueOnce(new Error('DB error'));
    const registerRes = await request(app).post('/api/auth/register').send({
      username: 'errorUser',
      email: 'error@test.com',
      password: 'Password123!',
    });
    expect(registerRes.status).toBe(500);

    // loginUser -> 500
    vi.spyOn(User, 'findOne').mockRejectedValueOnce(new Error('DB error'));
    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'error@test.com',
      password: 'Password123!',
    });
    expect(loginRes.status).toBe(500);
  });
});