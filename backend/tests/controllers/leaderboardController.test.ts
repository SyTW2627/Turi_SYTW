import { describe, it, expect, vi, afterEach } from 'vitest';
import type { Request, Response } from 'express';
import User from '../../src/models/User.js';
import { getLeaderboard, getMyRank } from '../../src/controllers/leaderboardController.js';

interface AuthRequest extends Request {
  user?: {
    id?: string;
    _id?: string;
    role?: string;
  };
}

const createMockResponse = () => {
  const res = {
    status: vi.fn().mockReturnThis(),
    json: vi.fn().mockReturnThis(),
  };
  return res as unknown as Response & {
    status: ReturnType<typeof vi.fn>;
    json: ReturnType<typeof vi.fn>;
  };
};

describe('Unit: leaderboardController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('getLeaderboard', () => {
    it('aplica valores por defecto, calcula ranks y normaliza campos opcionales', async () => {
      const mockUsers = [
        {
          _id: 'u1',
          username: 'elena_tfe',
          xp: 500,
          level: 5,
          coins: 120,
          consecutiveDays: 10,
          visitedMunicipalities: ['La Laguna', 'Adeje'],
          avatarUrl: 'https://img.test/elena.png',
        },
        {
          _id: 'u2',
          username: 'carlos_tfe',
          xp: 200,
          level: 2,
          coins: 50,
          consecutiveDays: 1,
        },
      ];

      const chain = {
        select: vi.fn().mockReturnThis(),
        sort: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue(mockUsers),
      };

      vi.spyOn(User, 'find').mockReturnValue(chain as unknown as ReturnType<typeof User.find>);
      vi.spyOn(User, 'countDocuments').mockResolvedValue(2 as never);

      const req = { query: {} } as Request;
      const res = createMockResponse();

      await getLeaderboard(req, res);

      expect(User.find).toHaveBeenCalledWith({ role: 'tourist' });
      expect(chain.sort).toHaveBeenCalledWith({ xp: -1, createdAt: 1 });
      expect(chain.skip).toHaveBeenCalledWith(0);
      expect(chain.limit).toHaveBeenCalledWith(10);
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        sortBy: 'xp',
        ranking: [
          {
            rank: 1,
            _id: 'u1',
            username: 'elena_tfe',
            xp: 500,
            level: 5,
            coins: 120,
            consecutiveDays: 10,
            visitedMunicipalitiesCount: 2,
            avatarUrl: 'https://img.test/elena.png',
          },
          {
            rank: 2,
            _id: 'u2',
            username: 'carlos_tfe',
            xp: 200,
            level: 2,
            coins: 50,
            consecutiveDays: 1,
            visitedMunicipalitiesCount: 0,
            avatarUrl: null,
          },
        ],
        pagination: {
          total: 2,
          page: 1,
          limit: 10,
          totalPages: 1,
        },
      });
    });

    it('acota limit a 50, page mínimo a 1 y respeta sortBy válido', async () => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        sort: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue([]),
      };

      vi.spyOn(User, 'find').mockReturnValue(chain as unknown as ReturnType<typeof User.find>);
      vi.spyOn(User, 'countDocuments').mockResolvedValue(0 as never);

      const req = {
        query: { limit: '999', page: '-2', sortBy: 'coins' },
      } as unknown as Request;
      const res = createMockResponse();

      await getLeaderboard(req, res);

      expect(chain.sort).toHaveBeenCalledWith({ coins: -1, createdAt: 1 });
      expect(chain.skip).toHaveBeenCalledWith(0);
      expect(chain.limit).toHaveBeenCalledWith(50);
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('hace fallback a xp si sortBy no es válido', async () => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        sort: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue([]),
      };

      vi.spyOn(User, 'find').mockReturnValue(chain as unknown as ReturnType<typeof User.find>);
      vi.spyOn(User, 'countDocuments').mockResolvedValue(0 as never);

      const req = { query: { sortBy: 'passwordHash' } } as unknown as Request;
      const res = createMockResponse();

      await getLeaderboard(req, res);

      expect(chain.sort).toHaveBeenCalledWith({ xp: -1, createdAt: 1 });
      expect(res.status).toHaveBeenCalledWith(200);
    });

    it('devuelve 500 si Mongoose lanza un error', async () => {
      const dbError = new Error('Fallo de conexión');
      vi.spyOn(User, 'find').mockImplementation(() => {
        throw dbError;
      });

      const req = { query: {} } as Request;
      const res = createMockResponse();

      await getLeaderboard(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      // No debe filtrar el error interno al cliente
      expect(res.json).toHaveBeenCalledWith({
        message: 'Error al obtener la clasificación',
      });
    });
  });

  describe('getMyRank', () => {
    it('devuelve 401 si no hay usuario autenticado en req.user', async () => {
      const req = { query: {} } as AuthRequest;
      const res = createMockResponse();

      await getMyRank(req, res);

      expect(res.status).toHaveBeenCalledWith(401);
      expect(res.json).toHaveBeenCalledWith({ message: 'No autenticado' });
    });

    it('devuelve 404 si el usuario no existe en la base de datos', async () => {
      const chain = {
        select: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue(null),
      };
      vi.spyOn(User, 'findById').mockReturnValue(chain as unknown as ReturnType<typeof User.findById>);

      const req = { user: { id: '507f1f77bcf86cd799439011' }, query: {} } as AuthRequest;
      const res = createMockResponse();

      await getMyRank(req, res);

      expect(res.status).toHaveBeenCalledWith(404);
      expect(res.json).toHaveBeenCalledWith({ message: 'Usuario no encontrado' });
    });

    it('calcula el rank usando req.user._id y el criterio sortBy indicado', async () => {
      const createdAt = new Date('2026-01-01T10:00:00Z');
      const mockUser = {
        _id: 'u3',
        username: 'lucia_tfe',
        xp: 300,
        level: 4,
        coins: 50,
        consecutiveDays: 2,
        visitedMunicipalities: ['La Orotava'],
        createdAt,
      };

      const chain = {
        select: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue(mockUser),
      };
      vi.spyOn(User, 'findById').mockReturnValue(chain as unknown as ReturnType<typeof User.findById>);
      vi.spyOn(User, 'countDocuments').mockResolvedValue(2 as never);

      const req = {
        user: { _id: 'u3' },
        query: { sortBy: 'level' },
      } as unknown as AuthRequest;
      const res = createMockResponse();

      await getMyRank(req, res);

      expect(User.findById).toHaveBeenCalledWith('u3');
      expect(User.countDocuments).toHaveBeenCalledWith({
        role: 'tourist',
        $or: [
          { level: { $gt: 4 } }, { level: 4, createdAt: { $lt: createdAt } },
        ],
      });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith({
        sortBy: 'level',
        rank: 3,
        user: {
          _id: 'u3',
          username: 'lucia_tfe',
          xp: 300,
          level: 4,
          coins: 50,
          consecutiveDays: 2,
          visitedMunicipalitiesCount: 1,
          avatarUrl: null,
        },
      });
    });

    it('devuelve 500 si falla la consulta a la base de datos', async () => {
      const dbError = new Error('Timeout en BD');
      const chain = {
        select: vi.fn().mockReturnThis(),
        lean: vi.fn().mockRejectedValue(dbError),
      };
      vi.spyOn(User, 'findById').mockReturnValue(chain as unknown as ReturnType<typeof User.findById>);

      const req = { user: { id: 'u3' }, query: {} } as AuthRequest;
      const res = createMockResponse();

      await getMyRank(req, res);

      expect(res.status).toHaveBeenCalledWith(500);
      // No debe filtrar el error interno al cliente
      expect(res.json).toHaveBeenCalledWith({
        message: 'Error al calcular tu posición',
      });
    });

    it('devuelve visitedMunicipalitiesCount en 0 si visitedMunicipalities no viene definido', async () => {
      const findByIdSpy = vi.spyOn(User, 'findById').mockReturnValueOnce({
        select: vi.fn().mockReturnValueOnce({
          lean: vi.fn().mockResolvedValueOnce({
            _id: 'u-sin-municipios',
            username: 'SinMunicipios',
            xp: 100,
            level: 1,
            coins: 0,
            consecutiveDays: 0,
            visitedMunicipalities: undefined,
            avatarUrl: undefined,
            createdAt: new Date(),
          }),
        }),
      } as never);
      const countSpy = vi.spyOn(User, 'countDocuments').mockResolvedValueOnce(0);

      const req = { user: { id: 'u-sin-municipios' }, query: {} } as unknown as Request;
      const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
      } as unknown as Response;

      await getMyRank(req, res);

      expect(res.status).toHaveBeenCalledWith(200);
      expect(res.json).toHaveBeenCalledWith(
        expect.objectContaining({
          rank: 1,
          user: expect.objectContaining({
            visitedMunicipalitiesCount: 0,
            avatarUrl: null,
          }),
        })
      );

      findByIdSpy.mockRestore();
      countSpy.mockRestore();
    });
  });
});