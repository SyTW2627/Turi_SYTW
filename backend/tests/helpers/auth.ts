import jwt from 'jsonwebtoken';

// Garantiza un secreto en los tests aunque el entorno no lo defina
process.env.JWT_SECRET ??= 'test_jwt_secret';

/** Devuelve la cabecera Cookie con un JWT válido para el usuario y rol indicados. */
export const authCookie = (id: string, role: string): string[] => {
  const token = jwt.sign({ id, role }, process.env.JWT_SECRET as string);
  return [`token=${token}`];
};
