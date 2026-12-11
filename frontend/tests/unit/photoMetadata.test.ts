import { describe, it, expect, vi } from 'vitest';
import exifr from 'exifr';
import { checkPhotoFile, readPhotoMetadata, validatePhotoMetadata } from '../../src/components/photoMetadata';

vi.mock('exifr', () => ({ default: { parse: vi.fn() } }));

// Misión en La Laguna con 50 m de radio (GeoJSON: [longitud, latitud])
const mission = { location: { coordinates: [-16.31, 28.48] }, validationRadiusMeters: 50 };
const now = new Date('2026-12-10T12:00:00');
const hoursAgo = (h: number) => new Date(now.getTime() - h * 60 * 60 * 1000);

describe('validatePhotoMetadata', () => {
  it('acepta una foto reciente hecha dentro del radio y devuelve sus coordenadas', () => {
    const result = validatePhotoMetadata({ latitude: 28.4801, longitude: -16.3101, DateTimeOriginal: hoursAgo(5) }, mission, now);

    expect(result).toMatchObject({ ok: true, lat: 28.4801, lng: -16.3101 });
    expect(result.ok && result.distance).toBeLessThanOrEqual(50);
  });

  it('usa CreateDate si la foto no tiene DateTimeOriginal', () => {
    const result = validatePhotoMetadata({ latitude: 28.48, longitude: -16.31, CreateDate: hoursAgo(1) }, mission, now);
    expect(result.ok).toBe(true);
  });

  it('acepta justo hasta 3 días y rechaza las fotos más antiguas', () => {
    expect(validatePhotoMetadata({ latitude: 28.48, longitude: -16.31, DateTimeOriginal: hoursAgo(72) }, mission, now).ok).toBe(true);

    const old = validatePhotoMetadata({ latitude: 28.48, longitude: -16.31, DateTimeOriginal: hoursAgo(24 * 5) }, mission, now);
    expect(old).toEqual({ ok: false, reason: 'La foto se hizo hace 5 días: solo valen fotos de los últimos 3 días.' });
  });

  it('rechaza fechas en el futuro (con una hora de margen por zonas horarias)', () => {
    expect(validatePhotoMetadata({ latitude: 28.48, longitude: -16.31, DateTimeOriginal: hoursAgo(-0.5) }, mission, now).ok).toBe(true);

    const future = validatePhotoMetadata({ latitude: 28.48, longitude: -16.31, DateTimeOriginal: hoursAgo(-3) }, mission, now);
    expect(future.ok).toBe(false);
    expect(!future.ok && future.reason).toContain('posterior a hoy');
  });

  it('rechaza fotos sin fecha o sin ubicación', () => {
    const noDate = validatePhotoMetadata({ latitude: 28.48, longitude: -16.31 }, mission, now);
    expect(!noDate.ok && noDate.reason).toContain('no guarda la fecha');

    const noGps = validatePhotoMetadata({ DateTimeOriginal: hoursAgo(2) }, mission, now);
    expect(!noGps.ok && noGps.reason).toContain('no guarda su ubicación');
  });

  it('rechaza fotos hechas fuera del radio indicando la distancia', () => {
    // ~1,1 km al norte del punto de la misión
    const far = validatePhotoMetadata({ latitude: 28.49, longitude: -16.31, DateTimeOriginal: hoursAgo(2) }, mission, now);
    expect(far.ok).toBe(false);
    expect(!far.ok && far.reason).toMatch(/^La foto se hizo a 1\.?112 m del punto de la misión: tiene que ser a menos de 50 m\.$/);
  });
});

describe('checkPhotoFile', () => {
  it('admite JPG, PNG y WebP de hasta 10 MB', () => {
    expect(checkPhotoFile(new File(['x'], 'foto.jpg', { type: 'image/jpeg' }))).toBeNull();
    expect(checkPhotoFile(new File(['x'], 'foto.webp', { type: 'image/webp' }))).toBeNull();
  });

  it('rechaza otros formatos y archivos demasiado grandes', () => {
    expect(checkPhotoFile(new File(['x'], 'foto.heic', { type: 'image/heic' }))).toContain('Formato no admitido');

    const big = new File(['x'], 'grande.jpg', { type: 'image/jpeg' });
    Object.defineProperty(big, 'size', { value: 11 * 1024 * 1024 });
    expect(checkPhotoFile(big)).toBe('La foto pesa más de 10 MB.');
  });
});

describe('readPhotoMetadata', () => {
  const file = new File(['x'], 'foto.jpg', { type: 'image/jpeg' });

  it('lee solo fecha y GPS de la foto con exifr', async () => {
    const meta = { latitude: 28.48, longitude: -16.31, DateTimeOriginal: new Date() };
    vi.mocked(exifr.parse).mockResolvedValue(meta);

    expect(await readPhotoMetadata(file)).toBe(meta);
    expect(exifr.parse).toHaveBeenCalledWith(file, expect.objectContaining({ gps: true, exif: true, xmp: false }));
  });

  it('devuelve un objeto vacío si la foto no tiene metadatos', async () => {
    vi.mocked(exifr.parse).mockResolvedValue(undefined);
    expect(await readPhotoMetadata(file)).toEqual({});
  });
});
