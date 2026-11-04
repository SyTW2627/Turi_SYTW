import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../../src/models/User.js';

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

describe('Modelo de Usuario', () => {
  it('Debe crear un usuario válido correctamente', async () => {
    const validUser = new User({
      username: 'user_test',
      email: 'user@test.com',
      passwordHash: 'hashed_password_123'
    });
    const savedUser = await validUser.save();

    expect(savedUser._id).toBeDefined();
    expect(savedUser.username).toBe('user_test');
    expect(savedUser.xp).toBe(0);
  });
  it('Debe fallar si se añaden más de 31 municipios', async () => {
    const tooManyMunicipalities = Array(32).fill('Municipio');

    const invalidUser = new User({
      username: 'viajero_extremo',
      email: 'viajero@test.com',
      passwordHash: 'hash',
      visitedMunicipalities: tooManyMunicipalities
    });
    let err: any;
    try {
      await invalidUser.save();
    } catch (error) {
      err = error;
    }
    expect(err).toBeDefined();
    expect(err.errors.visitedMunicipalities.message).toBe('No se pueden registrar más de 31 municipios');
  });
});

it('Debe rechazar la creación si falta el email', async () => {
  const incompleteUser = new User({
    username: 'sin_correo',
    passwordHash: 'hash'
  });
  await expect(incompleteUser.save()).rejects.toThrow();
});

it('Debe rechazar un usuario con email duplicado', async () => {
  await User.init();

  await new User({
    username: 'user1', email: 'unico@test.com', passwordHash: 'hash'
  }).save();

  const duplicateUser = new User({
    username: 'user2', email: 'unico@test.com', passwordHash: 'hash'
  });

  await expect(duplicateUser.save()).rejects.toThrow();
});