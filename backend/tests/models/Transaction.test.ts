import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Transaction from '../../src/models/Transaction.js';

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

describe('Modelo de Transacción', () => {
  it('Debe crear una transacción válida correctamente', async () => {
    const validTransaction = new Transaction({
      userId: new mongoose.Types.ObjectId(),
      amount: 100,
      type: 'Recompensa',
      referenceId: new mongoose.Types.ObjectId(),
      createdAt: new Date()
    });
    const savedTransaction = await validTransaction.save();

    expect(savedTransaction._id).toBeDefined();
    expect(savedTransaction.amount).toBe(100);
    expect(savedTransaction.type).toBe('Recompensa');
  });

  it('Debe fallar si el tipo de transacción no es válido', async () => {
    const invalidTransaction = new Transaction({
      userId: new mongoose.Types.ObjectId(),
      amount: 50,
      type: 'InvalidType',
      referenceId: new mongoose.Types.ObjectId(),
      createdAt: new Date()
    });
    let err: any;
    try {
      await invalidTransaction.save();
    } catch (error) {
      err = error;
    }
    expect(err).toBeDefined();
    expect(err.errors.type.message).toBe('`InvalidType` is not a valid enum value for path `type`.');
  });
});