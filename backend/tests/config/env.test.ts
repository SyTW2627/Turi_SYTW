import { describe, it, expect, afterEach, vi } from 'vitest';
import { getJwtSecret } from '../../src/config/env.js';

describe('getJwtSecret', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('lanza un error si JWT_SECRET no está definido', () => {
    vi.stubEnv('JWT_SECRET', '');

    expect(() => getJwtSecret()).toThrow('JWT_SECRET');
  });

  it('lee el valor en el momento de la llamada, no al importar el módulo', () => {
    vi.stubEnv('JWT_SECRET', 'secreto_cargado_despues');

    expect(getJwtSecret()).toBe('secreto_cargado_despues');
  });
});
