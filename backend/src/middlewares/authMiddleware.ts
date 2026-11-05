import type { Request, Response, NextFunction } from 'express';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    role: string;
  };
}

// Lo hice así de momento hasta que tengamos implementado JWT. Esto es solo para pruebas.
export const mockAuthenticate = (req: AuthRequest, res: Response, next: NextFunction): void => {
  const role = req.headers['x-test-role'] as string;
  const id = req.headers['x-test-id'] as string;

  if (!role || !id) {
    res.status(401).json({ message: 'No autenticado. Faltan cabeceras X-Test-Role y X-Test-Id.' });
    return;
  }

  req.user = { id, role };
  next();
};

export const checkRole = (allowedRoles: string[]) => {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: 'Usuario no autenticado' });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        message: `Acceso denegado. Se requiere uno de estos roles: ${allowedRoles.join(', ')}`
      });
      return;
    }

    next();
  };
};