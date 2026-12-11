import { describe, it, expect, vi } from 'vitest';

const { capture } = vi.hoisted(() => ({
  capture: {
    params: undefined as
      | ((req: unknown, file: unknown) => Promise<Record<string, unknown>>)
      | undefined,
  },
}));

vi.mock('multer-storage-cloudinary', () => ({
  CloudinaryStorage: vi.fn(function (opts: {
    params: (req: unknown, file: unknown) => Promise<Record<string, unknown>>;
  }) {
    capture.params = opts.params;
  }),
}));

describe('cloudinary config', () => {
  it('devuelve los parámetros de carpeta, formatos y transformación', async () => {
    await import('../../src/config/cloudinary.js');

    expect(capture.params).toBeDefined();
    const result = await capture.params!({}, {});

    expect(result).toEqual({
      folder: 'muro_guanche',
      allowed_formats: ['jpg', 'png', 'jpeg', 'webp'],
      transformation: [{ width: 1080, height: 1080, crop: 'limit', quality: 'auto' }],
    });
  });
});