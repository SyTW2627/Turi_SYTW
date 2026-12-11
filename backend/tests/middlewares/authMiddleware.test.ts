import { describe, it, expect, vi, afterEach } from 'vitest';
import type { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import '../helpers/auth.js';
import { authenticate, checkRole, type AuthRequest } from '../../src/middlewares/authMiddleware.js';

const mockResponse = () => {
  const res = {} as Response;
  res.status = vi.fn().mockReturnValue(res);
  res.json = vi.fn().mockReturnValue(res);
  return res;
};

describe('authMiddleware (Unit)', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('authenticate usa el JWT_SECRET vigente en la petición, no el del momento de importar', () => {
    // Reproduce el caso real: dotenv carga el .env después de importar el middleware
    vi.stubEnv('JWT_SECRET', 'secreto_cargado_tarde');
    const token = jwt.sign({ id: 'u1', role: 'tourist' }, 'secreto_cargado_tarde');
    const req = { cookies: { token } } as unknown as AuthRequest;
    const res = mockResponse();
    const next = vi.fn() as NextFunction;

    authenticate(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('authenticate debe devolver 401 si no hay cookie token', () => {
    const req = { cookies: {} } as unknown as AuthRequest;
    const res = mockResponse();
    const next = vi.fn() as NextFunction;

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  it('authenticate debe rellenar req.user y llamar a next() con un token válido', () => {
    const token = jwt.sign(
      { id: 'u1', role: 'admin' },
      process.env.JWT_SECRET as string
    );
    const req = { cookies: { token } } as unknown as AuthRequest;
    const res = mockResponse();
    const next = vi.fn() as NextFunction;

    authenticate(req, res, next);

    expect(req.user).toEqual({ id: 'u1', role: 'admin' });
    expect(next).toHaveBeenCalled();
  });

  it('checkRole debe devolver 403 si el usuario no tiene el rol requerido', () => {
    const req = { user: { id: 'u2', role: 'user' } } as unknown as AuthRequest;
    const res = mockResponse();
    const next = vi.fn() as NextFunction;

    checkRole(['admin'])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('checkRole debe llamar a next() si el usuario es admin', () => {
    const req = { user: { id: 'u1', role: 'admin' } } as unknown as AuthRequest;
    const res = mockResponse();
    const next = vi.fn() as NextFunction;

    checkRole(['admin'])(req, res, next);

    expect(next).toHaveBeenCalled();
  });

  it('authenticate debe devolver 403 si el token es inválido o ha expirado', () => {
    const req = { cookies: { token: 'token_falso_invalido' } } as unknown as AuthRequest;
    const res = mockResponse();
    const next = vi.fn() as NextFunction;

    authenticate(req, res, next);

    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('checkRole debe devolver 401 si req.user no está definido', () => {
    const req = {} as AuthRequest;
    const res = mockResponse();
    const next = vi.fn() as NextFunction;

    checkRole(['admin'])(req, res, next);

    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });
});