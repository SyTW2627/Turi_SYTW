import { describe, it, expect, beforeAll, afterAll, afterEach, vi } from 'vitest';
import express from 'express';
import cookieParser from 'cookie-parser';
import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { MongoMemoryServer } from 'mongodb-memory-server';
import '../helpers/auth.js';
import adminRoutes from '../../src/routes/adminRoutes.js';
import User from '../../src/models/User.js';
import Business from '../../src/models/Business.js';
import Mission from '../../src/models/Mission.js';
import Publication from '../../src/models/Publication.js';
import Reward from '../../src/models/Reward.js';
import Coupon from '../../src/models/Coupon.js';

const app = express();
app.use(express.json());
app.use(cookieParser());
app.use('/api/admin', adminRoutes);

const authCookie = (id: string, role: 'admin' | 'business' | 'tourist'): string[] => {
  const token = jwt.sign({ id, role }, process.env.JWT_SECRET as string);
  return [`token=${token}`];
};

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
  await Promise.all([User.syncIndexes(), Business.syncIndexes()]);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all([
    User.deleteMany({}),
    Business.deleteMany({}),
    Mission.deleteMany({}),
    Publication.deleteMany({}),
    Reward.deleteMany({}),
    Coupon.deleteMany({}),
  ]);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Control de acceso exclusivo de admin', () => {
  it('devuelve 403 si un comercio intenta acceder a usuarios, crear empresas o stats globales', async () => {
    const cookie = authCookie(new mongoose.Types.ObjectId().toString(), 'business');

    expect((await request(app).get('/api/admin/users').set('Cookie', cookie)).status).toBe(403);
    expect((await request(app).post('/api/admin/businesses').set('Cookie', cookie).send({})).status).toBe(403);
    expect((await request(app).get('/api/admin/dashboard/stats').set('Cookie', cookie)).status).toBe(403);
  });
});

describe('CRUD de Usuarios (/api/admin/users)', () => {
  it('GET lista usuarios sin passwordHash y aplica filtros de rol y búsqueda', async () => {
    const adminCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'admin');
    await User.create([
      { username: 'AnaTurista', email: 'ana@test.com', passwordHash: 'hash1', role: 'tourist' },
      { username: 'PepeComercio', email: 'pepe@test.com', passwordHash: 'hash2', role: 'business' },
    ]);

    // Sin filtros
    const allRes = await request(app).get('/api/admin/users').set('Cookie', adminCookie);
    expect(allRes.status).toBe(200);
    expect(allRes.body.data).toHaveLength(2);
    expect(allRes.body.data[0].passwordHash).toBeUndefined();

    // Con filtro de rol válido y búsqueda
    const filteredRes = await request(app)
      .get('/api/admin/users?role=tourist&search=ana')
      .set('Cookie', adminCookie);
    expect(filteredRes.status).toBe(200);
    expect(filteredRes.body.data).toHaveLength(1);
    expect(filteredRes.body.data[0].username).toBe('AnaTurista');

    // Rol inválido se ignora sin romper la consulta
    const invalidRoleRes = await request(app)
      .get('/api/admin/users?role=superadmin')
      .set('Cookie', adminCookie);
    expect(invalidRoleRes.status).toBe(200);
    expect(invalidRoleRes.body.data).toHaveLength(2);
  });

  it('GET devuelve 500 si falla la base de datos', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const adminCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'admin');
    vi.spyOn(User, 'find').mockImplementationOnce(() => {
      throw new Error('DB error');
    });

    const res = await request(app).get('/api/admin/users').set('Cookie', adminCookie);
    expect(res.status).toBe(500);
  });

  it('POST valida campos, crea usuarios por rol/comercio y gestiona errores 400, 409 y 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const adminCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'admin');
    const business = await Business.create({
      name: 'Guachinche Sur',
      cif: 'B11111111',
      municipality: 'Adeje',
      address: 'Calle 1',
    });

    // Validaciones 400 (campos faltantes y contraseña corta)
    expect((await request(app).post('/api/admin/users').set('Cookie', adminCookie).send({})).status).toBe(400);
    expect(
      (await request(app).post('/api/admin/users').set('Cookie', adminCookie).send({ username: 'u1' })).status
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/admin/users')
          .set('Cookie', adminCookie)
          .send({ username: 'u1', email: 'u1@test.com' })
      ).status
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/admin/users')
          .set('Cookie', adminCookie)
          .send({ username: 'u1', email: 'u1@test.com', password: '123' })
      ).status
    ).toBe(400);

    // Comercio con businessId inválido -> 400
    const badBizRes = await request(app)
      .post('/api/admin/users')
      .set('Cookie', adminCookie)
      .send({
        username: 'malComercio',
        email: 'mal@test.com',
        password: 'Password123!',
        role: 'business',
        businessId: 'no-valido',
      });
    expect(badBizRes.status).toBe(400);

    // Creación con rol por defecto (rol inválido -> tourist) y valores numéricos por defecto
    const defaultRes = await request(app)
      .post('/api/admin/users')
      .set('Cookie', adminCookie)
      .send({
        username: 'TuristaBase',
        email: 'BASE@test.com',
        password: 'Password123!',
        role: 'rol-inexistente',
      });
    expect(defaultRes.status).toBe(201);
    expect(defaultRes.body.data.role).toBe('tourist');
    expect(defaultRes.body.data.coins).toBe(0);

    // Creación de usuario business vinculado a comercio y con coins/xp/level
    const bizUserRes = await request(app)
      .post('/api/admin/users')
      .set('Cookie', adminCookie)
      .send({
        username: 'DueñoGuachinche',
        email: 'dueno@test.com',
        password: 'Password123!',
        role: 'business',
        businessId: business._id.toString(),
        coins: 50,
        xp: 200,
        level: 3,
      });
    expect(bizUserRes.status).toBe(201);
    expect(bizUserRes.body.data.businessId.name).toBe('Guachinche Sur');

    // Duplicado -> 409
    const dupRes = await request(app)
      .post('/api/admin/users')
      .set('Cookie', adminCookie)
      .send({
        username: 'TuristaBase',
        email: 'otro@test.com',
        password: 'Password123!',
      });
    expect(dupRes.status).toBe(409);

    // ValidationError -> 400
    vi.spyOn(User, 'create').mockRejectedValueOnce(new mongoose.Error.ValidationError());
    const valRes = await request(app)
      .post('/api/admin/users')
      .set('Cookie', adminCookie)
      .send({ username: 'ValErr', email: 'val@test.com', password: 'Password123!' });
    expect(valRes.status).toBe(400);

    // Error genérico -> 500
    vi.spyOn(User, 'create').mockRejectedValueOnce(new Error('DB error'));
    const errRes = await request(app)
      .post('/api/admin/users')
      .set('Cookie', adminCookie)
      .send({ username: 'Err500', email: 'err@test.com', password: 'Password123!' });
    expect(errRes.status).toBe(500);
  });

  it('PUT actualiza usuario, protege rol propio, maneja businessId y errores', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const admin = await User.create({
      username: 'AdminPrincipal',
      email: 'admin@test.com',
      passwordHash: 'hash',
      role: 'admin',
    });
    const target = await User.create({
      username: 'UsuarioObj',
      email: 'obj@test.com',
      passwordHash: 'hash',
      role: 'tourist',
    });
    const business = await Business.create({
      name: 'Bodega Norte',
      cif: 'B22222222',
      municipality: 'El Sauzal',
      address: 'Calle 2',
    });
    const adminCookie = authCookie(admin._id.toString(), 'admin');

    // ID inválido -> 400
    expect((await request(app).put('/api/admin/users/id-malo').set('Cookie', adminCookie).send({})).status).toBe(400);

    // Admin no puede quitarse su propio rol -> 400
    const selfDemote = await request(app)
      .put(`/api/admin/users/${admin._id}`)
      .set('Cookie', adminCookie)
      .send({ role: 'tourist' });
    expect(selfDemote.status).toBe(400);

    // Admin manteniendo su rol 'admin' sí puede actualizarse
    const selfKeep = await request(app)
      .put(`/api/admin/users/${admin._id}`)
      .set('Cookie', adminCookie)
      .send({ role: 'admin', coins: 99 });
    expect(selfKeep.status).toBe(200);

    // businessId inválido -> 400
    const badBiz = await request(app)
      .put(`/api/admin/users/${target._id}`)
      .set('Cookie', adminCookie)
      .send({ role: 'business', businessId: 'invalido' });
    expect(badBiz.status).toBe(400);

    // Actualización completa a business con businessId válido (sin $unset)
    const toBiz = await request(app)
      .put(`/api/admin/users/${target._id}`)
      .set('Cookie', adminCookie)
      .send({
        username: 'UsuarioEditado',
        email: 'EDITADO@test.com',
        role: 'business',
        businessId: business._id.toString(),
        coins: 120,
        xp: 400,
        level: 4,
      });
    expect(toBiz.status).toBe(200);
    expect(toBiz.body.data.businessId.name).toBe('Bodega Norte');

    // Quitar businessId explícitamente ('' y null) y cambiar de rol (con $unset)
    const unsetEmpty = await request(app)
      .put(`/api/admin/users/${target._id}`)
      .set('Cookie', adminCookie)
      .send({ businessId: '' });
    expect(unsetEmpty.status).toBe(200);
    expect(unsetEmpty.body.data.businessId).toBeUndefined();

    const unsetNull = await request(app)
      .put(`/api/admin/users/${target._id}`)
      .set('Cookie', adminCookie)
      .send({ businessId: null });
    expect(unsetNull.status).toBe(200);

    const backToTourist = await request(app)
      .put(`/api/admin/users/${target._id}`)
      .set('Cookie', adminCookie)
      .send({ role: 'tourist' });
    expect(backToTourist.status).toBe(200);

    // No encontrado -> 404
    const fakeId = new mongoose.Types.ObjectId().toString();
    expect((await request(app).put(`/api/admin/users/${fakeId}`).set('Cookie', adminCookie).send({})).status).toBe(404);

    // Duplicado -> 409
    const dupRes = await request(app)
      .put(`/api/admin/users/${target._id}`)
      .set('Cookie', adminCookie)
      .send({ email: 'admin@test.com' });
    expect(dupRes.status).toBe(409);

    // ValidationError -> 400
    vi.spyOn(User, 'findByIdAndUpdate').mockImplementationOnce(() => {
      throw new mongoose.Error.ValidationError();
    });
    expect(
      (await request(app).put(`/api/admin/users/${target._id}`).set('Cookie', adminCookie).send({ username: 'X' }))
        .status
    ).toBe(400);

    // Error no-objeto (cubre typeof !== 'object' en isDuplicateKeyError) -> 500
    vi.spyOn(User, 'findByIdAndUpdate').mockImplementationOnce(() => {
      throw 'error_texto';
    });
    expect(
      (await request(app).put(`/api/admin/users/${target._id}`).set('Cookie', adminCookie).send({ username: 'X' }))
        .status
    ).toBe(500);
  });

  it('DELETE elimina usuarios, impide autoborrado y maneja 400, 404 y 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const admin = await User.create({
      username: 'AdminDel',
      email: 'admindel@test.com',
      passwordHash: 'hash',
      role: 'admin',
    });
    const victim = await User.create({
      username: 'Borrar',
      email: 'borrar@test.com',
      passwordHash: 'hash',
      role: 'tourist',
    });
    const adminCookie = authCookie(admin._id.toString(), 'admin');

    expect((await request(app).delete('/api/admin/users/id-malo').set('Cookie', adminCookie)).status).toBe(400);
    expect((await request(app).delete(`/api/admin/users/${admin._id}`).set('Cookie', adminCookie)).status).toBe(400);
    expect(
      (await request(app).delete(`/api/admin/users/${new mongoose.Types.ObjectId()}`).set('Cookie', adminCookie)).status
    ).toBe(404);

    const okRes = await request(app).delete(`/api/admin/users/${victim._id}`).set('Cookie', adminCookie);
    expect(okRes.status).toBe(200);

    vi.spyOn(User, 'findByIdAndDelete').mockRejectedValueOnce(new Error('DB error'));
    expect((await request(app).delete(`/api/admin/users/${victim._id}`).set('Cookie', adminCookie)).status).toBe(500);
  });
});

describe('CRUD de Empresas (/api/admin/businesses)', () => {
  it('POST valida campos, crea comercio y maneja 409, ValidationError y 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const adminCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'admin');

    // Campos faltantes uno a uno -> 400
    expect((await request(app).post('/api/admin/businesses').set('Cookie', adminCookie).send({})).status).toBe(400);
    expect(
      (await request(app).post('/api/admin/businesses').set('Cookie', adminCookie).send({ name: 'Bar' })).status
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/admin/businesses')
          .set('Cookie', adminCookie)
          .send({ name: 'Bar', cif: 'B123' })
      ).status
    ).toBe(400);
    expect(
      (
        await request(app)
          .post('/api/admin/businesses')
          .set('Cookie', adminCookie)
          .send({ name: 'Bar', cif: 'B123', municipality: 'La Laguna' })
      ).status
    ).toBe(400);

    // Creación correcta -> 201
    const okRes = await request(app).post('/api/admin/businesses').set('Cookie', adminCookie).send({
      name: 'Tasca Chicharrera',
      cif: 'b33333333',
      municipality: 'Santa Cruz',
      address: 'Calle Castillo 10',
    });
    expect(okRes.status).toBe(201);
    expect(okRes.body.data.cif).toBe('B33333333');

    // CIF duplicado -> 409
    const dupRes = await request(app).post('/api/admin/businesses').set('Cookie', adminCookie).send({
      name: 'Otra Tasca',
      cif: 'B33333333',
      municipality: 'Santa Cruz',
      address: 'Calle Castillo 12',
    });
    expect(dupRes.status).toBe(409);

    // ValidationError -> 400
    vi.spyOn(Business, 'create').mockRejectedValueOnce(new mongoose.Error.ValidationError());
    const valRes = await request(app).post('/api/admin/businesses').set('Cookie', adminCookie).send({
      name: 'Bar Val',
      cif: 'B44444444',
      municipality: 'Arona',
      address: 'Av 1',
    });
    expect(valRes.status).toBe(400);

    // Error null (cubre error !== null en isDuplicateKeyError) -> 500
    vi.spyOn(Business, 'create').mockRejectedValueOnce(null);
    const errRes = await request(app).post('/api/admin/businesses').set('Cookie', adminCookie).send({
      name: 'Bar Err',
      cif: 'B55555555',
      municipality: 'Arona',
      address: 'Av 2',
    });
    expect(errRes.status).toBe(500);
  });

  it('PUT actualiza comercio y gestiona 400, 404, 409 y 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const adminCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'admin');
    const [b1, b2] = await Promise.all([
      Business.create({ name: 'Comercio 1', cif: 'B66666666', municipality: 'La Orotava', address: 'Dir 1' }),
      Business.create({ name: 'Comercio 2', cif: 'B77777777', municipality: 'Icod', address: 'Dir 2' }),
    ]);

    expect((await request(app).put('/api/admin/businesses/id-malo').set('Cookie', adminCookie).send({})).status).toBe(
      400
    );

    // Actualización completa
    const fullRes = await request(app).put(`/api/admin/businesses/${b1._id}`).set('Cookie', adminCookie).send({
      name: 'Comercio 1 Editado',
      cif: 'b66666667',
      municipality: 'Garachico',
      address: 'Dir Editada',
    });
    expect(fullRes.status).toBe(200);
    expect(fullRes.body.data.cif).toBe('B66666667');

    // Actualización vacía (cubre ramas falsas de los if)
    const emptyRes = await request(app).put(`/api/admin/businesses/${b1._id}`).set('Cookie', adminCookie).send({});
    expect(emptyRes.status).toBe(200);

    // No encontrado -> 404
    expect(
      (await request(app).put(`/api/admin/businesses/${new mongoose.Types.ObjectId()}`).set('Cookie', adminCookie).send({}))
        .status
    ).toBe(404);

    // CIF duplicado -> 409
    const dupRes = await request(app)
      .put(`/api/admin/businesses/${b1._id}`)
      .set('Cookie', adminCookie)
      .send({ cif: b2.cif });
    expect(dupRes.status).toBe(409);

    // ValidationError -> 400
    vi.spyOn(Business, 'findByIdAndUpdate').mockRejectedValueOnce(new mongoose.Error.ValidationError());
    expect(
      (await request(app).put(`/api/admin/businesses/${b1._id}`).set('Cookie', adminCookie).send({ name: 'X' })).status
    ).toBe(400);

    // Objeto con code !== 11000 (cubre última rama de isDuplicateKeyError) -> 500
    vi.spyOn(Business, 'findByIdAndUpdate').mockRejectedValueOnce({ code: 999 });
    expect(
      (await request(app).put(`/api/admin/businesses/${b1._id}`).set('Cookie', adminCookie).send({ name: 'X' })).status
    ).toBe(500);
  });

  it('DELETE elimina comercio, limpia referencias y gestiona 400, 404 y 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const adminCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'admin');
    const business = await Business.create({
      name: 'A Borrar',
      cif: 'B88888888',
      municipality: 'Tegueste',
      address: 'Plaza 1',
    });
    const user = await User.create({
      username: 'BizUser',
      email: 'bizuser@test.com',
      passwordHash: 'hash',
      role: 'business',
      businessId: business._id,
    });
    const mission = await Mission.create({
      title: 'Misión Sponsor',
      description: 'Desc',
      category: 'Gastronomía',
      municipality: 'Tegueste',
      sponsorId: business._id,
      location: { type: 'Point', coordinates: [-16.33, 28.52] },
      validationRadiusMeters: 100,
      xpReward: 100,
      coinReward: 20,
    });
    await Reward.create({
      businessId: business._id,
      title: 'Café',
      description: 'Gratis',
      costInCoins: 50,
      stock: 5,
      category: 'Gastronomía',
    });

    expect((await request(app).delete('/api/admin/businesses/id-malo').set('Cookie', adminCookie)).status).toBe(400);
    expect(
      (await request(app).delete(`/api/admin/businesses/${new mongoose.Types.ObjectId()}`).set('Cookie', adminCookie))
        .status
    ).toBe(404);

    const okRes = await request(app).delete(`/api/admin/businesses/${business._id}`).set('Cookie', adminCookie);
    expect(okRes.status).toBe(200);

    // Comprueba limpieza en cascada
    const updatedUser = await User.findById(user._id);
    const updatedMission = await Mission.findById(mission._id);
    expect(updatedUser?.businessId).toBeUndefined();
    expect(updatedMission?.sponsorId).toBeUndefined();
    expect(await Reward.countDocuments({ businessId: business._id })).toBe(0);

    vi.spyOn(Business, 'findByIdAndDelete').mockRejectedValueOnce(new Error('DB error'));
    expect((await request(app).delete(`/api/admin/businesses/${business._id}`).set('Cookie', adminCookie)).status).toBe(
      500
    );
  });
});

describe('Estadísticas globales (/api/admin/dashboard/stats)', () => {
  it('devuelve métricas en cero con base de datos vacía y cubre 500', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const adminCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'admin');

    const emptyRes = await request(app).get('/api/admin/dashboard/stats').set('Cookie', adminCookie);
    expect(emptyRes.status).toBe(200);
    expect(emptyRes.body.data.kpis.totalCoinsInCirculation).toBe(0);
    expect(emptyRes.body.data.activityLast7Days).toHaveLength(7);

    vi.spyOn(User, 'countDocuments').mockRejectedValueOnce(new Error('DB error'));
    const errRes = await request(app).get('/api/admin/dashboard/stats').set('Cookie', adminCookie);
    expect(errRes.status).toBe(500);
  });

  it('calcula KPIs, rangos, categorías, municipios y actividad de los últimos 7 días', async () => {
    const adminCookie = authCookie(new mongoose.Types.ObjectId().toString(), 'admin');

    const [novato, explorador, pro] = await Promise.all([
      User.create({ username: 'Novato', email: 'n@test.com', passwordHash: 'h', role: 'tourist', level: 1, coins: 100 }),
      User.create({ username: 'Explorador', email: 'e@test.com', passwordHash: 'h', role: 'tourist', level: 5, coins: 200 }),
      User.create({ username: 'Pro', email: 'p@test.com', passwordHash: 'h', role: 'tourist', level: 8, coins: 300 }),
      User.create({ username: 'AdminStat', email: 'a@test.com', passwordHash: 'h', role: 'admin' }),
    ]);

    const business = await Business.create({
      name: 'Café Teide',
      cif: 'B99999999',
      municipality: 'La Laguna',
      address: 'Calle Real 5',
      totalScannedCoupons: 4,
    });

    const [mCultura] = await Promise.all([
      Mission.create({
        title: 'Drago',
        description: 'Foto',
        category: 'Cultura',
        municipality: 'Icod de los Vinos',
        location: { type: 'Point', coordinates: [-16.72, 28.36] },
        validationRadiusMeters: 100,
        xpReward: 100,
        coinReward: 50,
      }),
      Mission.create({
        title: 'Mirador',
        description: 'Vistas',
        category: 'Naturaleza',
        municipality: 'La Orotava',
        location: { type: 'Point', coordinates: [-16.52, 28.38] },
        validationRadiusMeters: 100,
        xpReward: 150,
        coinReward: 75,
      }),
    ]);

    // Una publicación hoy (Cultura tiene 1 completada; Naturaleza queda con 0)
    await Publication.create({
      userId: novato._id,
      missionId: mCultura._id,
      descriptionPub: 'Increíble',
      imageUrl: 'https://example.com/drago.jpg',
      likes: [],
      validationCoords: { type: 'Point', coordinates: [-16.72, 28.36] },
      completedAt: new Date(),
    });

    const reward = await Reward.create({
      businessId: business._id,
      title: 'Barraquito',
      description: 'Gratis',
      costInCoins: 50,
      stock: 10,
      category: 'Gastronomía',
    });

    await Coupon.create([
      { userId: explorador._id, rewardId: reward._id, qrCode: 'qr-stat-1', status: 'Activo', acquiredAt: new Date() },
      { userId: pro._id, rewardId: reward._id, qrCode: 'qr-stat-2', status: 'Reclamado', acquiredAt: new Date() },
    ]);

    const res = await request(app).get('/api/admin/dashboard/stats').set('Cookie', adminCookie);

    expect(res.status).toBe(200);
    const { kpis, usersByRank, missionsByCategory, activityLast7Days, topBusinesses } = res.body.data;

    expect(kpis.totalUsers).toBe(4);
    expect(kpis.totalTourists).toBe(3);
    expect(kpis.totalCoinsInCirculation).toBe(600);
    expect(kpis.activeCoupons).toBe(1);
    expect(kpis.redeemedCoupons).toBe(1);
    expect(usersByRank).toEqual([
      { name: 'Turista Novato', value: 1 },
      { name: 'Explorador', value: 1 },
      { name: 'Chicharrero Pro', value: 1 },
    ]);
    expect(missionsByCategory).toEqual(
      expect.arrayContaining([
        { category: 'Cultura', missions: 1, completions: 1 },
        { category: 'Naturaleza', missions: 1, completions: 0 },
      ])
    );
    expect(activityLast7Days[6].publications).toBe(1);
    expect(activityLast7Days[6].coupons).toBe(2);
    expect(activityLast7Days[6].newUsers).toBe(4);
    expect(topBusinesses[0].name).toBe('Café Teide');
  });
});