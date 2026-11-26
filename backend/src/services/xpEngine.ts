import User, { type IUser } from '../models/User.js';

export interface XpRewardResult {
  user: IUser;
  xpAdded: number;
  coinsAdded: number;
  leveledUp: boolean;
  previousLevel: number;
  newLevel: number;
  nextLevelXp: number;
  rankName: string;
}

export const getRankNameByLevel = (level: number): string => {
  if (level >= 7) return 'Chicharrero Pro';
  if (level >= 4) return 'Explorador';
  return 'Turista Novato';
};

export const getNextLevelXp = (level: number): number => {
  return (level + 1) * 250;
};

/**
 * Añade XP y monedas a un usuario, recalculando automáticamente si sube de nivel.
 */
export const grantRewardsToUser = async (
  userId: string,
  xpAmount: number,
  coinsAmount: number = 0,
  municipality?: string
): Promise<XpRewardResult> => {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error('Usuario no encontrado al asignar experiencia');
  }

  const previousLevel = user.level || 1;
  user.xp = (user.xp || 0) + xpAmount;
  user.coins = (user.coins || 0) + coinsAmount;

  // Registrar municipio visitado si aplica y no estaba registrado
  if (
    municipality &&
    !user.visitedMunicipalities.includes(municipality) &&
    user.visitedMunicipalities.length < 31
  ) {
    user.visitedMunicipalities.push(municipality);
  }

  // Bucle de subida de nivel (soporta subir múltiples niveles de golpe)
  let leveledUp = false;
  while (user.xp >= getNextLevelXp(user.level)) {
    user.level += 1;
    leveledUp = true;
  }

  await user.save();

  return {
    user,
    xpAdded: xpAmount,
    coinsAdded: coinsAmount,
    leveledUp,
    previousLevel,
    newLevel: user.level,
    nextLevelXp: getNextLevelXp(user.level),
    rankName: getRankNameByLevel(user.level),
  };
};