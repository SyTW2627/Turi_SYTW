import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import '../helpers/auth.js';
import authRoutes from '../../src/routes/authRoutes.js';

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
