import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Publication from '../../src/models/Publication.js';

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);
});

afterEach(async () => {
  await mongoose.connection.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Modelo de Publicación', () => {
  it('Debe crear una publicación válida correctamente', async () => {
    const validPublication = new Publication({
      userId: new mongoose.Types.ObjectId(),
      missionId: new mongoose.Types.ObjectId(),
      imageUrl: 'https://example.com/image.jpg',
      validationCoords: { type: 'Point', coordinates: [40.7128, -74.0060] },
      likes: [],
      completedAt: new Date()
    });
    const savedPublication = await validPublication.save();

    expect(savedPublication._id).toBeDefined();
    expect(savedPublication.imageUrl).toBe('https://example.com/image.jpg');
    expect(savedPublication.validationCoords.type).toBe('Point');
  });

  it('Debe fallar si falta la URL de la imagen', async () => {
    const invalidPublication = new Publication({
      userId: new mongoose.Types.ObjectId(),
      missionId: new mongoose.Types.ObjectId(),
      validationCoords: { type: 'Point', coordinates: [40.7128, -74.0060] },
      likes: [],
      completedAt: new Date()
    });

    await expect(invalidPublication.save()).rejects.toThrow();
  });
});