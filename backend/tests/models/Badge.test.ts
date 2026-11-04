import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Badge from '../../src/models/Badge.js';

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

describe('Modelo de Badge', () => {
  it('Debe crear un badge válido correctamente', async () => {
    const validBadge = new Badge({
      name: 'Explorador',
      description: 'Visita 10 municipios diferentes',
      iconUrl: 'https://example.com/badge-icon.png',
      conditionType: 'visitedMunicipalities',
      conditionValue: 10
    });
    const savedBadge = await validBadge.save();

    expect(savedBadge._id).toBeDefined();
    expect(savedBadge.name).toBe('Explorador');
    expect(savedBadge.conditionType).toBe('visitedMunicipalities');
  });

  it('Debe fallar si falta el nombre del badge', async () => {
    const invalidBadge = new Badge({
      description: 'Falta el nombre',
      iconUrl: 'https://example.com/badge-icon.png',
      conditionType: 'visitedMunicipalities',
      conditionValue: 5
    });
    let err: any;
    try {
      await invalidBadge.save();
    } catch (error) {
      err = error;
    }
    expect(err).toBeDefined();
    expect(err.errors.name.message).toBe('Path `name` is required.');
  });
});