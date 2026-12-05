import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import express, { type Request, type Response, type NextFunction } from 'express';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../../src/models/User.js';
import leaderboardRoutes from '../../src/routes/leaderboardRoutes.js';

interface TestAuthRequest extends Request {
  user?: { id: string };
}

// Ajusta el nombre del export ('authMiddleware') si en tu proyecto se llama distinto
vi.mock('../../src/middlewares/authMiddleware', () => ({
  authenticate: (req: TestAuthRequest, res: Response, next: NextFunction) => {
    const testUserId = req.headers['x-test-user-id'];
    if (typeof testUserId === 'string' && testUserId.length > 0) {
      req.user = { id: testUserId };
      next();
      return;
    }
    res.status(401).json({ message: 'No autenticado' });
  },
}));

const app = express();
app.use(express.json());
app.use('/api/leaderboard', leaderboardRoutes);

describe('Integration: API de Clasificación (/api/leaderboard)', () => {
  let mongoServer: MongoMemoryServer;

  beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
  });

  afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
  });

  beforeEach(async () => {
    await User.deleteMany({});
  });

  const seedUsers = async () => {
    const baseTime = new Date('2026-01-01T10:00:00Z').getTime();

    const tourist1 = await User.create({
      username: 'elena_tfe',
      email: 'elena@test.com',
      passwordHash: 'hash1',
      xp: 500,
      level: 5,
      coins: 120,
      consecutiveDays: 10,
      visitedMunicipalities: ['La Laguna', 'Santa Cruz'],
      role: 'tourist',
      createdAt: new Date(baseTime),
    });

    const tourist2 = await User.create({
      username: 'carlos_tfe',
      email: 'carlos@test.com',
      passwordHash: 'hash2',
      xp: 300,
      level: 3,
      coins: 400,
      consecutiveDays: 4,
      visitedMunicipalities: ['Adeje'],
      role: 'tourist',
      createdAt: new Date(baseTime + 1000),
    });

    // Empatado en XP con carlos_tfe, pero creado después (debe quedar por debajo)
    const tourist3 = await User.create({
      username: 'lucia_tfe',
      email: 'lucia@test.com',
      passwordHash: 'hash3',
      xp: 300,
      level: 4,
      coins: 50,
      consecutiveDays: 2,
      visitedMunicipalities: [],
      role: 'tourist',
      createdAt: new Date(baseTime + 2000),
    });

    // Roles que NO deben aparecer en la clasificación
    await User.create({
      username: 'superadmin',
      email: 'admin@test.com',
      passwordHash: 'hash4',
      xp: 9999,
      role: 'admin',
    });

    await User.create({
      username: 'guachinche_pro',
      email: 'biz@test.com',
      passwordHash: 'hash5',
      xp: 8888,
      role: 'business',
    });

    return { tourist1, tourist2, tourist3 };
  };

  describe('GET /api/leaderboard', () => {
    it('debe devolver solo turistas ordenados por xp descendente con desempate por antigüedad y sin datos sensibles', async () => {
      await seedUsers();

      const res = await request(app).get('/api/leaderboard');

      expect(res.status).toBe(200);
      expect(res.body.sortBy).toBe('xp');
      expect(res.body.pagination).toEqual({
        total: 3,
        page: 1,
        limit: 10,
        totalPages: 1,
      });

      expect(res.body.ranking).toHaveLength(3);
      expect(res.body.ranking[0]).toMatchObject({
        rank: 1,
        username: 'elena_tfe',
        xp: 500,
        visitedMunicipalitiesCount: 2,
      });
      expect(res.body.ranking[1]).toMatchObject({
        rank: 2,
        username: 'carlos_tfe',
        xp: 300,
      });
      expect(res.body.ranking[2]).toMatchObject({
        rank: 3,
        username: 'lucia_tfe',
        xp: 300,
      });

      // Comprobar que no se filtran campos sensibles
      expect(res.body.ranking[0].passwordHash).toBeUndefined();
      expect(res.body.ranking[0].email).toBeUndefined();
    });

    it('debe paginar correctamente y calcular el rank según la página', async () => {
      await seedUsers();

      const res = await request(app).get('/api/leaderboard?page=2&limit=2');

      expect(res.status).toBe(200);
      expect(res.body.pagination).toEqual({
        total: 3,
        page: 2,
        limit: 2,
        totalPages: 2,
      });
      expect(res.body.ranking).toHaveLength(1);
      expect(res.body.ranking[0]).toMatchObject({
        rank: 3,
        username: 'lucia_tfe',
      });
    });

    it('debe permitir ordenar por coins y hacer fallback a xp si sortBy no es válido', async () => {
      await seedUsers();

      const resCoins = await request(app).get('/api/leaderboard?sortBy=coins');
      expect(resCoins.status).toBe(200);
      expect(resCoins.body.sortBy).toBe('coins');
      expect(resCoins.body.ranking[0].username).toBe('carlos_tfe');

      const resInvalid = await request(app).get('/api/leaderboard?sortBy=passwordHash');
      expect(resInvalid.status).toBe(200);
      expect(resInvalid.body.sortBy).toBe('xp');
      expect(resInvalid.body.ranking[0].username).toBe('elena_tfe');
    });
  });

  describe('GET /api/leaderboard/me', () => {
    it('debe devolver 401 si el usuario no está autenticado', async () => {
      const res = await request(app).get('/api/leaderboard/me');
      expect(res.status).toBe(401);
    });

    it('debe devolver la posición exacta respetando el desempate por createdAt', async () => {
      const { tourist3 } = await seedUsers();

      const res = await request(app)
        .get('/api/leaderboard/me')
        .set('x-test-user-id', String(tourist3._id));

      expect(res.status).toBe(200);
      expect(res.body.sortBy).toBe('xp');
      expect(res.body.rank).toBe(3);
      expect(res.body.user).toMatchObject({
        username: 'lucia_tfe',
        xp: 300,
      });
    });

    it('debe devolver 404 si el usuario autenticado no existe en la base de datos', async () => {
      const fakeId = new mongoose.Types.ObjectId().toString();

      const res = await request(app)
        .get('/api/leaderboard/me')
        .set('x-test-user-id', fakeId);

      expect(res.status).toBe(404);
    });
  });
});