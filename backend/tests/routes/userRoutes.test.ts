import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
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
import { getPublicUserProfile, updateMyProfile } from '../../src/controllers/userController.js';

const JWT_SECRET = process.env.JWT_SECRET as string;

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/users', userRoutes);
app.get('/api/users/public/:id', getPublicUserProfile);
app.put('/api/users/me-unauth', updateMyProfile);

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

describe('Errores 500 en /api/users (bloques catch)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('devuelve 500 en GET /me, GET /:id y PUT /me si falla la base de datos', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => { });
    const fakeId = new mongoose.Types.ObjectId();
    const token = jwt.sign({ id: fakeId, role: 'tourist' }, JWT_SECRET);

    // getMyProfile -> 500
    vi.spyOn(User, 'findById').mockImplementationOnce(() => {
      throw new Error('DB error');
    });
    const meRes = await request(app)
      .get('/api/users/me')
      .set('Cookie', [`token=${token}`]);
    expect(meRes.status).toBe(500);

    // getUserProfile -> 500
    vi.spyOn(User, 'findById').mockImplementationOnce(() => {
      throw new Error('DB error');
    });
    const profileRes = await request(app)
      .get(`/api/users/${fakeId}`)
      .set('Cookie', [`token=${token}`]);
    expect(profileRes.status).toBe(500);

    // updateMyProfile -> 500
    vi.spyOn(User, 'findByIdAndUpdate').mockImplementationOnce(() => {
      throw new Error('DB error');
    });
    const updateRes = await request(app)
      .put('/api/users/me')
      .set('Cookie', [`token=${token}`])
      .send({ username: 'Fallo' });
    expect(updateRes.status).toBe(500);
  });
});

describe('getPublicUserProfile - Perfil público', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('devuelve 400 si el ID no es un ObjectId válido', async () => {
    const res = await request(app).get('/api/users/public/id-invalido');

    expect(res.status).toBe(400);
    expect(res.body.message).toBe('ID de usuario inválido');
  });

  it('devuelve 404 si el usuario no existe', async () => {
    const fakeId = new mongoose.Types.ObjectId();

    const res = await request(app).get(`/api/users/public/${fakeId}`);

    expect(res.status).toBe(404);
    expect(res.body.message).toBe('Usuario no encontrado');
  });

  it('devuelve el perfil público sin email ni passwordHash y calcula el rango Explorador', async () => {
    const user = await User.create({
      username: 'ExploradorPublico',
      email: 'oculto@test.com',
      passwordHash: 'secreto',
      xp: 1200,
      level: 5,
      consecutiveDays: 4,
      visitedMunicipalities: ['La Laguna', 'Tegueste'],
    });

    const res = await request(app).get(`/api/users/public/${user._id}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.username).toBe('ExploradorPublico');
    expect(res.body.data.rankName).toBe('Explorador');
    expect(res.body.data.email).toBeUndefined();
    expect(res.body.data.passwordHash).toBeUndefined();
  });

  it('calcula el rango Chicharrero Pro para nivel 7 o superior', async () => {
    const user = await User.create({
      username: 'ProPublico',
      email: 'pro@test.com',
      passwordHash: 'secreto',
      xp: 2500,
      level: 8,
    });

    const res = await request(app).get(`/api/users/public/${user._id}`);

    expect(res.status).toBe(200);
    expect(res.body.data.rankName).toBe('Chicharrero Pro');
  });

  it('devuelve 500 si falla la base de datos', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => { });
    const fakeId = new mongoose.Types.ObjectId();
    vi.spyOn(User, 'findById').mockImplementationOnce(() => {
      throw new Error('DB error');
    });

    const res = await request(app).get(`/api/users/public/${fakeId}`);

    expect(res.status).toBe(500);
    expect(res.body.success).toBe(false);
  });
});

describe('Ramas restantes de userController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('GET /api/users/me devuelve 404 si el usuario del token no existe', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    const token = jwt.sign({ id: fakeId, role: 'tourist' }, JWT_SECRET);

    const res = await request(app)
      .get('/api/users/me')
      .set('Cookie', [`token=${token}`]);

    expect(res.status).toBe(404);
  });

  it('getPublicUserProfile cubre el fallback de populate y el filtrado de badges', async () => {
    const user = await User.create({
      username: 'ConInsignia',
      email: 'insignia@test.com',
      passwordHash: 'secreto',
      unlockedBadges: [new mongoose.Types.ObjectId()],
    });

    vi.spyOn(User.prototype, 'populate')
      .mockRejectedValueOnce(new Error('falla unlockedBadges'))
      .mockRejectedValueOnce(new Error('falla badges'));

    const res = await request(app).get(`/api/users/public/${user._id}`);

    expect(res.status).toBe(200);
    expect(res.body.data.badges).toHaveLength(1);
  });

  it('updateMyProfile devuelve 401 si req.user no tiene id', async () => {
    const res = await request(app)
      .put('/api/users/me-unauth')
      .send({ username: 'SinAuth' });

    expect(res.status).toBe(401);
  });

  it('cubre rango Explorador en getUserProfile y error no-Error en getPublicUserProfile', async () => {
    const user = await User.create({
      username: 'ExploradorMid',
      email: 'mid@test.com',
      passwordHash: 'hash',
      level: 5,
      xp: 0,
    });
    const token = jwt.sign({ id: user._id, role: 'tourist' }, JWT_SECRET);

    const profileRes = await request(app)
      .get(`/api/users/${user._id}`)
      .set('Cookie', [`token=${token}`]);
    expect(profileRes.status).toBe(200);
    expect(profileRes.body.rankName).toBe('Explorador');

    vi.spyOn(console, 'error').mockImplementation(() => { });
    vi.spyOn(User, 'findById').mockImplementationOnce(() => {
      throw 'error_string';
    });
    const errRes = await request(app).get(`/api/users/public/${user._id}`);
    expect(errRes.status).toBe(500);
    expect(errRes.body.error).toBe('error_string');
  });

  it('getPublicUserProfile cubre los valores por defecto cuando faltan campos opcionales', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    vi.spyOn(User, 'findById').mockReturnValueOnce({
      select: vi.fn().mockResolvedValueOnce({
        _id: fakeId,
        username: 'PerfilIncompleto',
        xp: 0,
        level: undefined,
        unlockedBadges: undefined,
        badges: 'no-es-array',
        consecutiveDays: 0,
        visitedMunicipalities: undefined,
        populate: vi.fn().mockResolvedValue(undefined),
      }),
    } as never);

    const res = await request(app).get(`/api/users/public/${fakeId}`);

    expect(res.status).toBe(200);
    expect(res.body.data.level).toBe(1);
    expect(res.body.data.badges).toEqual([]);
    expect(res.body.data.visitedMunicipalities).toEqual([]);
  });

  it('getPublicUserProfile usa [] si faltan tanto unlockedBadges como badges', async () => {
    const fakeId = new mongoose.Types.ObjectId();
    vi.spyOn(User, 'findById').mockReturnValueOnce({
      select: vi.fn().mockResolvedValueOnce({
        _id: fakeId,
        username: 'SinInsignias',
        xp: 0,
        level: 1,
        unlockedBadges: undefined,
        badges: undefined,
        consecutiveDays: 0,
        visitedMunicipalities: [],
        populate: vi.fn().mockResolvedValue(undefined),
      }),
    } as never);

    const res = await request(app).get(`/api/users/public/${fakeId}`);

    expect(res.status).toBe(200);
    expect(res.body.data.badges).toEqual([]);
  });
});