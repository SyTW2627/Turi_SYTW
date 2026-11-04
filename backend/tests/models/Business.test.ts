import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Business from '../../src/models/Business.js';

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

describe('Modelo de Negocio', () => {
  it('Debe crear un negocio válido correctamente', async () => {
    const validBusiness = new Business({
      name: 'Bar Plaza',
      cif: 'A12345678',
      municipality: 'Santa Cruz de Tenerife',
      address: 'Calle Inventada, 1',
      totalScannedCoupons: 10
    });
    const savedBusiness = await validBusiness.save();

    expect(savedBusiness._id).toBeDefined();
    expect(savedBusiness.name).toBe('Bar Plaza');
    expect(savedBusiness.cif).toBe('A12345678');
  });

  it('Debe fallar si falta el CIF', async () => {
    const invalidBusiness = new Business({
      name: 'Negocio sin CIF',
      municipality: 'La Laguna',
      address: 'Calle Inventada, 2'
    });
    let err: any;
    try {
      await invalidBusiness.save();
    } catch (error) {
      err = error;
    }
    expect(err).toBeDefined();
    expect(err.errors.cif.message).toBe('Path `cif` is required.');
  });
});