import mongoose from 'mongoose';
import dotenv from 'dotenv';
import bcrypt from 'bcrypt'; // O 'bcryptjs' según lo que uses en tu backend
import User from './models/User.js';
import Reward from './models/Reward.js';

dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/turi';

const seedData = async () => {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('Conectado a MongoDB...');

    // Limpiar usuarios de prueba anteriores
    await User.deleteMany({ email: { $in: ['admin@turistrpg.com', 'test@turistrpg.com'] } });

    // Cifrar la contraseña real que ingresarás en el formulario de login
    const plainPassword = 'admin123';
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    // 1. Crear Usuario Administrador / Comercio
    const adminUser = await User.create({
      username: 'comercio_admin',
      email: 'admin@turistrpg.com',
      passwordHash: hashedPassword, // 👈 Hash real compatible con bcrypt.compare
      role: 'admin',
      coins: 0,
      level: 99,
      xp: 0
    });

    console.log('\n--- USUARIO ADMIN CREADO CON ÉXITO ---');
    console.log(`Email: ${adminUser.email}`);
    console.log(`Contraseña: ${plainPassword}`);
    console.log(`Admin ID: ${adminUser._id}`);
    console.log('-------------------------------------\n');

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Error al insertar el admin:', error);
    process.exit(1);
  }
};

seedData();