import mongoose from 'mongoose';
import bcrypt from 'bcrypt';
import dotenv from 'dotenv';

// Importa tus modelos (Ajusta las rutas si tu carpeta de modelos está en otro sitio)
import User from './models/User.js';
import Business from './models/Business.js';
import Badge from './models/Badge.js';
import Mission from './models/Mission.js';
import Reward from './models/Reward.js';
import Publication from './models/Publication.js';
import Comment from './models/Comment.js';

dotenv.config();

const seedDB = async () => {
  try {
    // 1. Conectar a MongoDB Atlas
    await mongoose.connect(process.env.MONGODB_URI as string);
    console.log('Conectado a MongoDB Atlas. Iniciando limpieza y poblado...');

    // 2. Limpiar bases de datos anteriores
    await Promise.all([
      User.deleteMany({}), Business.deleteMany({}), Badge.deleteMany({}),
      Mission.deleteMany({}), Reward.deleteMany({}), Publication.deleteMany({}),
      Comment.deleteMany({})
    ]);
    console.log('Bases de datos limpias.');

    // 3. Crear Insignias (Badges)
    const badges = await Badge.insertMany([
      { name: 'Explorador Novato', description: 'Completa tus primeras 3 misiones.', iconUrl: 'https://api.dicebear.com/7.x/icons/svg?seed=compass', conditionType: 'missions_total', conditionValue: 3 },
      { name: 'Rey del Guachinche', description: 'Visita 5 guachinches distintos.', iconUrl: 'https://api.dicebear.com/7.x/icons/svg?seed=wine', conditionType: 'category_gastronomia', conditionValue: 5 },
      { name: 'Corona del Teide', description: 'Llega al punto más alto de España.', iconUrl: 'https://api.dicebear.com/7.x/icons/svg?seed=mountain', conditionType: 'specific_mission', conditionValue: 1 },
      { name: 'Conquistador de Anaga', description: 'Explora los senderos de laurisilva.', iconUrl: 'https://api.dicebear.com/7.x/icons/svg?seed=leaf', conditionType: 'municipality_anaga', conditionValue: 1 }
    ]);

    // 4. Crear Comercios
    const businesses = await Business.insertMany([
      { name: 'Guachinche El Cubano', cif: 'B12345678', municipality: 'La Orotava', address: 'Calle El Cubano 12' },
      { name: 'Loro Parque', cif: 'A87654321', municipality: 'Puerto de la Cruz', address: 'Av. Loro Parque s/n' },
      { name: 'Teleférico del Teide', cif: 'A11223344', municipality: 'La Orotava', address: 'Cañadas del Teide' },
      { name: 'Bodegas Monje', cif: 'B44332211', municipality: 'El Sauzal', address: 'Calle Cruz de Leandro 36' }
    ]);

    // 5. Crear Usuarios (Contraseña para todos: 123456)
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash('123456', salt);

    const users = await User.insertMany([
      { username: 'AdminTuri', email: 'admin@turi.com', passwordHash, role: 'admin', xp: 5000, level: 25 },
      // Vinculado a 'Guachinche El Cubano': solo gestiona las recompensas y cupones de ese comercio
      { username: 'GuachincheCubano', email: 'biz1@turi.com', passwordHash, role: 'business', businessId: businesses[0]!._id, xp: 0, level: 1 },
      { username: 'Ayoze_TF', email: 'ayoze@ejemplo.com', passwordHash, role: 'tourist', xp: 1250, level: 12, coins: 450, visitedMunicipalities: ['La Orotava', 'Santa Cruz', 'La Laguna'], unlockedBadges: [badges[0]!._id, badges[3]!._id], avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Ayoze_TF' },
      { username: 'Dacil_Sur', email: 'dacil@ejemplo.com', passwordHash, role: 'tourist', xp: 450, level: 5, coins: 120, visitedMunicipalities: ['Arona', 'Adeje'], unlockedBadges: [badges[0]!._id], avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Dacil' },
      { username: 'Jonay99', email: 'jonay@ejemplo.com', passwordHash, role: 'tourist', xp: 3200, level: 18, coins: 850, visitedMunicipalities: ['Tacoronte', 'El Sauzal', 'Tegueste', 'La Orotava', 'Puerto de la Cruz'], unlockedBadges: [badges[0]!._id, badges[1]!._id, badges[2]!._id], consecutiveDays: 14, avatarUrl: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Jonay99' }
    ]);

    // 6. Crear Misiones Reales en Tenerife
    const missions = await Mission.insertMany([
      { title: 'Sendero Bosque de los Enigmas', description: 'Saca una foto de la espesa niebla en la laurisilva.', category: 'Naturaleza', municipality: 'La Laguna', validationRadiusMeters: 200, xpReward: 300, coinReward: 200, location: { type: 'Point', coordinates: [-16.276, 28.530] } },
      { title: 'Foto en el Drago Milenario', description: 'Visita el árbol más famoso de Canarias y saca un selfie.', category: 'Cultura', municipality: 'Icod de los Vinos', validationRadiusMeters: 100, xpReward: 200, coinReward: 100, location: { type: 'Point', coordinates: [-16.722, 28.366] } },
      { title: 'Roques de García', description: 'Captura el billete de mil pesetas (Roque Cinchado) con el Teide de fondo.', category: 'Naturaleza', municipality: 'La Orotava', validationRadiusMeters: 300, xpReward: 500, coinReward: 300, sponsorId: businesses[2]!._id, location: { type: 'Point', coordinates: [-16.630, 28.223] } },
      { title: 'Un buen Escaldón', description: 'Visita El Cubano y tómate un buen escaldón de gofio.', category: 'Gastronomía', municipality: 'La Orotava', validationRadiusMeters: 50, xpReward: 150, coinReward: 250, sponsorId: businesses[0]!._id, location: { type: 'Point', coordinates: [-16.522, 28.391] } },
      { title: 'Baño en el Caletón', description: 'Refréscate en las piscinas naturales de Garachico.', category: 'Ocio', municipality: 'Garachico', validationRadiusMeters: 100, xpReward: 200, coinReward: 100, location: { type: 'Point', coordinates: [-16.765, 28.373] } }
    ]);

    // 7. Crear Recompensas en la Tienda
    await Reward.insertMany([
      { businessId: businesses[0]!._id, title: 'Menú 2x1 en Guachinche', description: 'Paga un menú y llévate el segundo gratis.', costInCoins: 250, stock: 15, isActive: true, category: 'Gastronomía' },
      { businessId: businesses[0]!._id, title: 'Postre de Quesillo Casero', description: 'Un quesillo gratis por consumir más de 10€.', costInCoins: 100, stock: 50, isActive: true, category: 'Gastronomía' },
      { businessId: businesses[1]!._id, title: 'Entrada Loro Parque (-20%)', description: 'Descuento para residentes.', costInCoins: 500, stock: 10, isActive: true, category: 'Ocio' },
      { businessId: businesses[3]!._id, title: 'Cata de Vinos Gratis', description: 'Cata de 2 vinos canarios en nuestras bodegas.', costInCoins: 350, stock: 5, isActive: true, category: 'Gastronomía' }
    ]);

    // 8. Crear Publicaciones para el Muro Social
    const pubs = await Publication.insertMany([
      { userId: users[2]!._id, missionId: missions[0]!._id, imageUrl: 'https://images.unsplash.com/photo-1542332213-9b5a5a3fad35?q=80&w=1000&auto=format&fit=crop', descriptionPub: 'Brutal la niebla hoy en la laurisilva. ¡Misión completada y 200 monedas! 🌿✨', validationCoords: { type: 'Point', coordinates: [-16.276, 28.530] }, likes: [users[3]!._id, users[4]!._id], completedAt: new Date(Date.now() - 18 * 60000) },
      { userId: users[3]!._id, missionId: missions[3]!._id, imageUrl: 'https://images.unsplash.com/photo-1574484284002-952d92456975?q=80&w=1000&auto=format&fit=crop', descriptionPub: 'Probando el escaldón y carne fiesta tras subir al Teide. ¡Estoy gozando!', validationCoords: { type: 'Point', coordinates: [-16.522, 28.391] }, likes: [users[2]!._id], completedAt: new Date(Date.now() - 42 * 60000) },
      { userId: users[4]!._id, missionId: missions[2]!._id, imageUrl: 'https://images.unsplash.com/photo-1554316027-2b7e19036a99?q=80&w=1000&auto=format&fit=crop', descriptionPub: 'El Roque Cinchado nunca defrauda. Qué pasada de isla tenemos. 🌋', validationCoords: { type: 'Point', coordinates: [-16.630, 28.223] }, likes: [users[2]!._id, users[3]!._id], completedAt: new Date(Date.now() - 120 * 60000) }
    ]);

    // 9. Crear Comentarios
    await Comment.insertMany([
      { userId: users[3]!._id, publicationId: pubs[0]!._id, text: '¡Qué pasote de foto! Yo voy mañana.', postedAt: new Date(Date.now() - 15 * 60000) },
      { userId: users[2]!._id, publicationId: pubs[1]!._id, text: 'De mis sitios favoritos, ¡pídete la ropa vieja!', postedAt: new Date(Date.now() - 30 * 60000) }
    ]);

    console.log('Base de datos poblada con éxito. ¡Ya puedes abrir tu app!');
    process.exit(0);
  } catch (error) {
    console.error('Error al poblar la base de datos:', error);
    process.exit(1);
  }
};

seedDB();