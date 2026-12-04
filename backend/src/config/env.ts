/**
 * Devuelve el secreto JWT. Se lee en cada llamada (no al importar el módulo)
 * para no depender del orden en que se carga dotenv.
 */
export const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    throw new Error('JWT_SECRET no está definido en las variables de entorno');
  }
  return secret;
};
