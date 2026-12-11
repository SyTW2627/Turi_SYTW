import { describe, it, expect, vi, afterEach } from 'vitest';
import User from '../../src/models/User.js';
import {
  grantRewardsToUser,
  getRankNameByLevel,
  parseCoordinates,
} from '../../src/services/xpEngine.js';

describe('xpEngine (Unit)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('grantRewardsToUser lanza error si el usuario no existe', async () => {
    vi.spyOn(User, 'findById').mockResolvedValueOnce(null);

    await expect(grantRewardsToUser('id-inexistente', 100)).rejects.toThrow(
      'Usuario no encontrado al asignar experiencia'
    );
  });

  it('grantRewardsToUser sube de nivel (incluso varios de golpe) y registra municipio', async () => {
    const fakeUser = {
      level: 1,
      xp: 0,
      coins: 10,
      visitedMunicipalities: [] as string[],
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(User, 'findById').mockResolvedValueOnce(fakeUser as never);

    // Nivel 1 -> requiere 500 XP para nivel 2 y 750 XP para nivel 3
    const result = await grantRewardsToUser('u1', 800, 50, 'La Laguna');

    expect(result.leveledUp).toBe(true);
    expect(result.previousLevel).toBe(1);
    expect(result.newLevel).toBe(3);
    expect(fakeUser.coins).toBe(60);
    expect(fakeUser.visitedMunicipalities).toContain('La Laguna');
    expect(fakeUser.save).toHaveBeenCalled();
  });

  it('getRankNameByLevel devuelve el rango correcto para cada tramo', () => {
    expect(getRankNameByLevel(1)).toBe('Turista Novato');
    expect(getRankNameByLevel(4)).toBe('Explorador');
    expect(getRankNameByLevel(7)).toBe('Chicharrero Pro');
  });

  it('parseCoordinates rechaza valores no numéricos o fuera de rango', () => {
    expect(parseCoordinates('abc', -16.5)).toBeNull();
    expect(parseCoordinates(95, -16.5)).toBeNull();
    expect(parseCoordinates(28.4, -200)).toBeNull();
    expect(parseCoordinates('28.4', '-16.5')).toEqual({ lat: 28.4, lng: -16.5 });
  });

  it('grantRewardsToUser aplica valores por defecto si level, xp o coins vienen vacíos', async () => {
    const fakeUser = {
      level: 0,
      xp: 0,
      coins: 0,
      visitedMunicipalities: [] as string[],
      save: vi.fn().mockResolvedValue(undefined),
    };
    vi.spyOn(User, 'findById').mockResolvedValueOnce(fakeUser as never);

    const result = await grantRewardsToUser('u2', 10);

    expect(result.previousLevel).toBe(1);
    expect(result.coinsAdded).toBe(0);
    expect(fakeUser.xp).toBe(10);
  });
});