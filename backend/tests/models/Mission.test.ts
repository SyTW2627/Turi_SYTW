import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Mission from '../../src/models/Mission.js';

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

describe('Modelo de Misión', () => {
  it('Debe guardar una misión válida con coordenadas GeoJSON correctas', async () => {
    const validMission = new Mission({
      title: 'Visita al Teide',
      description: 'Llega al mirador',
      category: 'Naturaleza',
      municipality: 'La Orotava',
      location: { type: 'Point', coordinates: [28.270234007508943, -16.6388160576717] },
      xpReward: 500,
      coinReward: 50
    });

    const saved = await validMission.save();
    expect(saved.location.type).toBe('Point');
    expect(saved.validationRadiusMeters).toBe(50);
  });

  it('Debe fallar si la estructura GeoJSON no declara el tipo Point', async () => {
    const invalidMission = new Mission({
      title: 'Misión Rota',
      description: 'Falla el GeoJSON',
      category: 'Test',
      municipality: 'Adeje',
      location: { type: 'Polygon', coordinates: [] },
      xpReward: 10,
      coinReward: 10
    });

    await expect(invalidMission.save()).rejects.toThrow();
  });
});