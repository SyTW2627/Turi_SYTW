import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import Comment from '../../src/models/Comment.js';
import { getFeed, LikeSystem, getComments, addComment, createPublication, } from '../../src/controllers/socialController.js';
import request from 'supertest';
import express from 'express';
import cookieParser from 'cookie-parser';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { authCookie } from '../helpers/auth.js';
import socialRoutes from '../../src/routes/socialRoutes.js';
import Mission from '../../src/models/Mission.js';
import Publication from '../../src/models/Publication.js';
import User from '../../src/models/User.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/social', socialRoutes);
app.get('/api/social-unauth/feed', getFeed);
app.post('/api/social-unauth/publications/:id/like', LikeSystem);
app.get('/api/social-unauth/comments', getComments);
app.post('/api/social-unauth/publications/:id/comments', addComment);
app.post('/api/social-unauth/publications', createPublication);

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterEach(async () => {
  await mongoose.connection.dropDatabase();
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

// Misión en [-16.5, 28.4] con radio de 50 m
const MISSION_LAT = 28.4;
const MISSION_LNG = -16.5;

const createMission = () =>
  Mission.create({
    title: 'Mirador de Humboldt',
    description: 'Visita el mirador',
    category: 'Naturaleza',
    municipality: 'La Orotava',
    location: { type: 'Point', coordinates: [MISSION_LNG, MISSION_LAT] },
    validationRadiusMeters: 50,
    xpReward: 100,
    coinReward: 20,
  });

const createUser = () =>
  User.create({ username: 'jugador', email: 'jugador@test.com', passwordHash: 'hash' });

const publish = (userId: string, body: Record<string, unknown>) =>
  request(app)
    .post('/api/social/publications')
    .set('Cookie', authCookie(userId, 'tourist'))
    .send({ descriptionPub: 'Vistas brutales', imageUrl: 'https://img.test/foto.jpg', ...body });

describe('POST /api/social/publications', () => {
  it('devuelve 400 si no se envían coordenadas', async () => {
    const mission = await createMission();
    const user = await createUser();

    const res = await publish(user._id.toString(), { missionId: mission._id.toString() });

    expect(res.status).toBe(400);
    expect(await Publication.countDocuments()).toBe(0);
    expect((await User.findById(user._id))?.xp).toBe(0);
  });

  it('devuelve 403 si el jugador está fuera del radio de la misión', async () => {
    const mission = await createMission();
    const user = await createUser();

    // ~1 km al norte de la misión
    const res = await publish(user._id.toString(), {
      missionId: mission._id.toString(),
      lat: MISSION_LAT + 0.01,
      lng: MISSION_LNG,
    });

    expect(res.status).toBe(403);
    expect(await Publication.countDocuments()).toBe(0);
    expect((await User.findById(user._id))?.xp).toBe(0);
  });

  it('publica y da la recompensa si el jugador está dentro del radio', async () => {
    const mission = await createMission();
    const user = await createUser();

    const res = await publish(user._id.toString(), {
      missionId: mission._id.toString(),
      lat: MISSION_LAT,
      lng: MISSION_LNG,
    });

    expect(res.status).toBe(201);
    const updated = await User.findById(user._id);
    expect(updated?.xp).toBe(100);
    expect(updated?.coins).toBe(20);
    expect(updated?.completedMissions.map(String)).toContain(mission._id.toString());
  });

  it('devuelve 409 si la misión ya estaba completada y no repite la recompensa', async () => {
    const mission = await createMission();
    const user = await createUser();
    const body = { missionId: mission._id.toString(), lat: MISSION_LAT, lng: MISSION_LNG };

    await publish(user._id.toString(), body);
    const res = await publish(user._id.toString(), body);

    expect(res.status).toBe(409);
    expect(await Publication.countDocuments()).toBe(1);
    expect((await User.findById(user._id))?.xp).toBe(100);
  });

  it('solo da una recompensa aunque lleguen dos peticiones a la vez', async () => {
    const mission = await createMission();
    const user = await createUser();
    const body = { missionId: mission._id.toString(), lat: MISSION_LAT, lng: MISSION_LNG };

    const responses = await Promise.all([
      publish(user._id.toString(), body),
      publish(user._id.toString(), body),
    ]);

    expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
    expect((await User.findById(user._id))?.xp).toBe(100);
  });
});

describe('GET /api/social/feed', () => {
  it('devuelve primero la publicación completada más recientemente', async () => {
    const mission = await createMission();
    const user = await createUser();
    const base = { userId: user._id, missionId: mission._id, imageUrl: 'x', validationCoords: { type: 'Point' as const, coordinates: [MISSION_LNG, MISSION_LAT] } };

    // Se insertan en orden cronológico: la antigua primero
    await Publication.create({ ...base, descriptionPub: 'antigua', completedAt: new Date('2026-01-01') });
    await Publication.create({ ...base, descriptionPub: 'reciente', completedAt: new Date('2026-06-01') });

    const res = await request(app)
      .get('/api/social/feed')
      .set('Cookie', authCookie(user._id.toString(), 'tourist'));

    expect(res.status).toBe(200);
    expect(res.body.data.map((p: { descriptionPub: string }) => p.descriptionPub)).toEqual(['reciente', 'antigua']);
  });

  it('calcula likesCount e isLikedByUser cuando una publicación tiene likes', async () => {
    const mission = await createMission();
    const user = await createUser();
    await Publication.create({
      userId: user._id,
      missionId: mission._id,
      imageUrl: 'x',
      descriptionPub: 'Con like',
      likes: [user._id],
      validationCoords: { type: 'Point', coordinates: [MISSION_LNG, MISSION_LAT] },
    });

    const res = await request(app)
      .get('/api/social/feed')
      .set('Cookie', authCookie(user._id.toString(), 'tourist'));

    expect(res.status).toBe(200);
    expect(res.body.data[0].likesCount).toBe(1);
    expect(res.body.data[0].isLikedByUser).toBe(true);
  });
});

describe('POST /api/social/publications/:id/like', () => {
  it('permite dar y quitar me gusta a una publicación', async () => {
    const mission = await createMission();
    const user = await createUser();
    const pub = await Publication.create({
      userId: user._id,
      missionId: mission._id,
      imageUrl: 'https://img.test/foto.jpg',
      descriptionPub: 'Foto en el mirador',
      validationCoords: { type: 'Point', coordinates: [MISSION_LNG, MISSION_LAT] },
    });

    const cookie = authCookie(user._id.toString(), 'tourist');

    // Dar like
    const firstLike = await request(app)
      .post(`/api/social/publications/${pub._id}/like`)
      .set('Cookie', cookie);
    expect(firstLike.status).toBe(200);
    expect((await Publication.findById(pub._id))?.likes.map(String)).toContain(user._id.toString());

    // Quitar like
    const secondLike = await request(app)
      .post(`/api/social/publications/${pub._id}/like`)
      .set('Cookie', cookie);
    expect(secondLike.status).toBe(200);
    expect((await Publication.findById(pub._id))?.likes.map(String)).not.toContain(user._id.toString());
  });

  it('devuelve 404 si la publicación no existe', async () => {
    const user = await createUser();
    const fakeId = new mongoose.Types.ObjectId();

    const res = await request(app)
      .post(`/api/social/publications/${fakeId}/like`)
      .set('Cookie', authCookie(user._id.toString(), 'tourist'));

    expect(res.status).toBe(404);
  });
});

describe('GET y POST /api/social/publications/:id/comments', () => {
  it('añade un comentario y lo devuelve al listar comentarios', async () => {
    const mission = await createMission();
    const user = await createUser();
    const pub = await Publication.create({
      userId: user._id,
      missionId: mission._id,
      imageUrl: 'https://img.test/foto.jpg',
      descriptionPub: 'Foto con comentarios',
      validationCoords: { type: 'Point', coordinates: [MISSION_LNG, MISSION_LAT] },
    });
    const cookie = authCookie(user._id.toString(), 'tourist');

    const postRes = await request(app)
      .post(`/api/social/publications/${pub._id}/comments`)
      .set('Cookie', cookie)
      .send({ text: '¡Qué fotaza!' });

    expect([200, 201]).toContain(postRes.status);

    const getRes = await request(app)
      .get(`/api/social/publications/${pub._id}/comments`)
      .set('Cookie', cookie);

    expect(getRes.status).toBe(200);
    const comments = Array.isArray(getRes.body) ? getRes.body : getRes.body.data;
    expect(comments).toHaveLength(1);
    expect(comments[0].text).toBe('¡Qué fotaza!');
  });

  it('devuelve 400 si el comentario está vacío', async () => {
    const mission = await createMission();
    const user = await createUser();
    const pub = await Publication.create({
      userId: user._id,
      missionId: mission._id,
      imageUrl: 'https://img.test/foto.jpg',
      descriptionPub: 'Foto sin comentario',
      validationCoords: { type: 'Point', coordinates: [MISSION_LNG, MISSION_LAT] },
    });

    const res = await request(app)
      .post(`/api/social/publications/${pub._id}/comments`)
      .set('Cookie', authCookie(user._id.toString(), 'tourist'))
      .send({ text: '   ' });

    expect(res.status).toBe(400);
  });
});

describe('Ramas restantes y errores 500 en socialController', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('cubre los 401 sin req.user y el 400 sin publicationId en getComments', async () => {
    const fakeId = new mongoose.Types.ObjectId().toString();

    expect((await request(app).get('/api/social-unauth/feed')).status).toBe(401);
    expect((await request(app).post(`/api/social-unauth/publications/${fakeId}/like`)).status).toBe(401);
    expect((await request(app).get('/api/social-unauth/comments')).status).toBe(400);
    expect(
      (await request(app).post(`/api/social-unauth/publications/${fakeId}/comments`).send({ text: 'Hola' })).status
    ).toBe(401);
    expect((await request(app).post('/api/social-unauth/publications').send({})).status).toBe(401);
  });

  it('cubre validaciones 400 y 404 en POST /api/social/publications', async () => {
    const user = await createUser();
    const cookie = authCookie(user._id.toString(), 'tourist');
    const fakeMissionId = new mongoose.Types.ObjectId().toString();

    // Sin missionId -> 400
    const noMission = await request(app)
      .post('/api/social/publications')
      .set('Cookie', cookie)
      .send({ descriptionPub: 'Texto válido' });
    expect(noMission.status).toBe(400);

    // Sin descriptionPub -> 400
    const noDesc = await request(app)
      .post('/api/social/publications')
      .set('Cookie', cookie)
      .send({ missionId: fakeMissionId, descriptionPub: '   ' });
    expect(noDesc.status).toBe(400);

    // Misión inexistente -> 404
    const notFound = await request(app)
      .post('/api/social/publications')
      .set('Cookie', cookie)
      .send({ missionId: fakeMissionId, descriptionPub: 'Vistas', lat: MISSION_LAT, lng: MISSION_LNG });
    expect(notFound.status).toBe(404);
  });

  it('cubre los errores 500 de todos los endpoints de socialController', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => { });
    const userId = new mongoose.Types.ObjectId().toString();
    const fakeId = new mongoose.Types.ObjectId().toString();
    const cookie = authCookie(userId, 'tourist');

    // getFeed -> 500
    vi.spyOn(Publication, 'find').mockImplementationOnce(() => {
      throw new Error('DB error');
    });
    expect((await request(app).get('/api/social/feed').set('Cookie', cookie)).status).toBe(500);

    // LikeSystem -> 500
    vi.spyOn(Publication, 'findById').mockRejectedValueOnce(new Error('DB error'));
    expect((await request(app).post(`/api/social/publications/${fakeId}/like`).set('Cookie', cookie)).status).toBe(500);

    // getComments -> 500
    vi.spyOn(Comment, 'find').mockImplementationOnce(() => {
      throw new Error('DB error');
    });
    expect((await request(app).get(`/api/social/publications/${fakeId}/comments`).set('Cookie', cookie)).status).toBe(500);

    // addComment -> 500
    vi.spyOn(Comment, 'create').mockRejectedValueOnce(new Error('DB error'));
    expect(
      (await request(app).post(`/api/social/publications/${fakeId}/comments`).set('Cookie', cookie).send({ text: 'Hola' }))
        .status
    ).toBe(500);

    // createPublication -> 500
    vi.spyOn(Mission, 'findById').mockRejectedValueOnce(new Error('DB error'));
    expect(
      (
        await request(app)
          .post('/api/social/publications')
          .set('Cookie', cookie)
          .send({ missionId: fakeId, descriptionPub: 'Vistas', lat: MISSION_LAT, lng: MISSION_LNG })
      ).status
    ).toBe(500);
  });

  it('cubre publicaciones sin array de likes en getFeed y LikeSystem', async () => {
    const userId = new mongoose.Types.ObjectId().toString();
    const fakePubId = new mongoose.Types.ObjectId();
    const cookie = authCookie(userId, 'tourist');

    vi.spyOn(Publication, 'find').mockReturnValueOnce({
      sort: vi.fn().mockReturnThis(),
      skip: vi.fn().mockReturnThis(),
      limit: vi.fn().mockReturnThis(),
      populate: vi.fn().mockReturnThis(),
      lean: vi.fn().mockResolvedValueOnce([{ _id: fakePubId, likes: null }]),
    } as never);
    const feedRes = await request(app).get('/api/social/feed').set('Cookie', cookie);
    expect(feedRes.status).toBe(200);
    expect(feedRes.body.data[0].likesCount).toBe(0);

    vi.spyOn(Publication, 'findById').mockResolvedValueOnce({ _id: fakePubId, likes: null } as never);
    vi.spyOn(Publication, 'findByIdAndUpdate').mockResolvedValueOnce({ likes: [userId] } as never);
    const likeRes = await request(app).post(`/api/social/publications/${fakePubId}/like`).set('Cookie', cookie);
    expect(likeRes.status).toBe(200);
  });
});