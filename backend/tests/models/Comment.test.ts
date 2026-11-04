/**
 * const CommentSchema: Schema = new Schema({
   userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
   publicationId: { type: Schema.Types.ObjectId, ref: 'Publication', required: true },
   text: { type: String, required: true },
   postedAt: { type: Date, default: Date.now }
 });
 */

import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import Comment from '../../src/models/Comment.js';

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

describe('Modelo de Comentario', () => {
  it('Debe crear un comentario válido correctamente', async () => {
    const validComment = new Comment({
      userId: new mongoose.Types.ObjectId(),
      publicationId: new mongoose.Types.ObjectId(),
      text: 'Este es un comentario de prueba',
      postedAt: new Date()
    });
    const savedComment = await validComment.save();

    expect(savedComment._id).toBeDefined();
    expect(savedComment.text).toBe('Este es un comentario de prueba');
  });

  it('Debe fallar si falta el texto del comentario', async () => {
    const invalidComment = new Comment({
      userId: new mongoose.Types.ObjectId(),
      publicationId: new mongoose.Types.ObjectId(),
      postedAt: new Date()
    });

    await expect(invalidComment.save()).rejects.toThrow();
  });
});