/**
 * Validación de fotos subidas desde el dispositivo para completar una misión.
 * Se leen los metadatos EXIF (fecha y GPS) y se comprueba que la foto es reciente y se hizo en la zona.
 * El backend vuelve a validar el radio con las coordenadas que se le envían (las del EXIF).
 */

/** Antigüedad máxima de la foto. */
export const MAX_PHOTO_AGE_DAYS = 3;
/** Margen para fechas "en el futuro" por relojes o zonas horarias que no coinciden. */
const FUTURE_TOLERANCE_MS = 60 * 60 * 1000;
/** Tamaño máximo del archivo. */
export const MAX_PHOTO_SIZE_MB = 10;
/** Formatos que acepta la subida (Cloudinary: jpg, png, webp). */
export const ACCEPTED_PHOTO_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

const DAY_MS = 24 * 60 * 60 * 1000;

// Fórmula de Haversine para calcular la distancia entre dos puntos geográficos
export const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  const R = 6371e3; // Radio de la Tierra en metros
  const calcLat1 = (lat1 * Math.PI) / 180;
  const calcLat2 = (lat2 * Math.PI) / 180;
  const deltaLat = ((lat2 - lat1) * Math.PI) / 180;
  const deltaLon = ((lon2 - lon1) * Math.PI) / 180;

  const a =
    Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
    Math.cos(calcLat1) * Math.cos(calcLat2) * Math.sin(deltaLon / 2) * Math.sin(deltaLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(R * c); // Distancia en metros
};

/** Lo que nos interesa del EXIF (exifr ya convierte el GPS a grados decimales y las fechas a Date). */
export interface PhotoMetadata {
  latitude?: number;
  longitude?: number;
  DateTimeOriginal?: Date;
  CreateDate?: Date;
}

interface MissionArea {
  location: { coordinates: number[] }; // GeoJSON: [longitud, latitud]
  validationRadiusMeters: number;
}

export type PhotoCheck =
  | { ok: true; lat: number; lng: number; takenAt: Date; distance: number }
  | { ok: false; reason: string };

/** Lee fecha y GPS de la foto. exifr se carga solo cuando hace falta (no pesa en la carga inicial). */
export async function readPhotoMetadata(file: File): Promise<PhotoMetadata> {
  const { default: exifr } = await import('exifr');
  const output = await exifr.parse(file, {
    tiff: true,
    exif: true,
    gps: true,
    xmp: false,
    icc: false,
    iptc: false,
    jfif: false,
    ihdr: false,
    interop: false,
  });
  return output ?? {};
}

const isValidDate = (value: unknown): value is Date => value instanceof Date && !Number.isNaN(value.getTime());

/** Comprueba tipo y tamaño antes de leer los metadatos. */
export function checkPhotoFile(file: File): string | null {
  if (!ACCEPTED_PHOTO_TYPES.includes(file.type)) {
    return 'Formato no admitido: sube una foto JPG, PNG o WebP.';
  }
  if (file.size > MAX_PHOTO_SIZE_MB * 1024 * 1024) {
    return `La foto pesa más de ${MAX_PHOTO_SIZE_MB} MB.`;
  }
  return null;
}

/** Valida que la foto sea de los últimos días y que se hiciera dentro del radio de la misión. */
export function validatePhotoMetadata(meta: PhotoMetadata, mission: MissionArea, now: Date = new Date()): PhotoCheck {
  const takenAt = isValidDate(meta.DateTimeOriginal) ? meta.DateTimeOriginal : isValidDate(meta.CreateDate) ? meta.CreateDate : null;
  if (!takenAt) {
    return { ok: false, reason: 'Esta foto no guarda la fecha en la que se hizo. Usa la cámara de la misión o sube la foto original.' };
  }

  const age = now.getTime() - takenAt.getTime();
  if (age < -FUTURE_TOLERANCE_MS) {
    return { ok: false, reason: 'La fecha de la foto es posterior a hoy. Revisa la fecha de tu dispositivo.' };
  }
  if (age > MAX_PHOTO_AGE_DAYS * DAY_MS) {
    const days = Math.floor(age / DAY_MS);
    return { ok: false, reason: `La foto se hizo hace ${days} días: solo valen fotos de los últimos ${MAX_PHOTO_AGE_DAYS} días.` };
  }

  const { latitude, longitude } = meta;
  if (typeof latitude !== 'number' || typeof longitude !== 'number' || !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    return {
      ok: false,
      reason: 'Esta foto no guarda su ubicación. Usa la cámara de la misión o sube la foto original (algunos móviles borran la ubicación al compartirla).',
    };
  }

  const [missionLng, missionLat] = mission.location.coordinates;
  const distance = calculateDistance(latitude, longitude, missionLat, missionLng);
  if (distance > mission.validationRadiusMeters) {
    return {
      ok: false,
      reason: `La foto se hizo a ${distance.toLocaleString('es-ES')} m del punto de la misión: tiene que ser a menos de ${mission.validationRadiusMeters} m.`,
    };
  }

  return { ok: true, lat: latitude, lng: longitude, takenAt, distance };
}
