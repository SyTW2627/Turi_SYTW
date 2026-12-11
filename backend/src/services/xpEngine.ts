import User, { type IUser } from '../models/User.js';
import Mission, { type IMission } from '../models/Mission.js';

const EARTH_RADIUS_METERS = 6378100;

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

/** Convierte lat/lng recibidos a números válidos; null si faltan o no son coordenadas reales. */
export const parseCoordinates = (lat: unknown, lng: unknown): { lat: number; lng: number } | null => {
  if (lat === undefined || lng === undefined || lat === '' || lng === '') return null;
  const latNum = Number(lat);
  const lngNum = Number(lng);
  if (!Number.isFinite(latNum) || !Number.isFinite(lngNum)) return null;
  if (Math.abs(latNum) > 90 || Math.abs(lngNum) > 180) return null;
  return { lat: latNum, lng: lngNum };
};

export type MissionCompletionResult =
  | { status: 'completed'; reward: XpRewardResult }
  | { status: 'out_of_range' }
  | { status: 'already_completed' };

/**
 * Completa una misión: comprueba en MongoDB que el jugador está dentro del radio,
 * la marca como completada de forma atómica (solo una vez) y después da la recompensa.
 */
export const completeMissionForUser = async (
  userId: string,
  mission: IMission,
  coords: { lat: number; lng: number }
): Promise<MissionCompletionResult> => {
  const inRange = await Mission.exists({
    _id: mission._id,
    location: {
      $geoWithin: {
        $centerSphere: [[coords.lng, coords.lat], mission.validationRadiusMeters / EARTH_RADIUS_METERS],
      },
    },
  });
  if (!inRange) return { status: 'out_of_range' };

  // Solo modifica si la misión aún no estaba en la lista: dos peticiones simultáneas no pueden cobrarla dos veces
  const marked = await User.updateOne(
    { _id: userId, completedMissions: { $ne: mission._id } },
    { $push: { completedMissions: mission._id } }
  );
  if (marked.modifiedCount === 0) return { status: 'already_completed' };

  const reward = await grantRewardsToUser(userId, mission.xpReward, mission.coinReward, mission.municipality);
  return { status: 'completed', reward };
};