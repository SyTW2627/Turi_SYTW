import express from 'express';
import cors from 'cors';
import missionsRoutes from './routes/missionsRoutes.js'; // 1. Importas el router
import storeRoutes from './routes/storeRoutes.js'; // Rutas de la tienda
import adminRoutes from './routes/adminRoutes.js'; // Rutas de administradores
import leaderboardRoutes from './routes/leaderboardRoutes.js'; // Rutas del leaderboard
import cookieParser from 'cookie-parser';
import authRoutes from './routes/authRoutes.js';
import socialRoutes from './routes/socialRoutes.js'; // Rutas del feed


const app = express();

app.use(cors());
app.use(express.json({ limit: '5mb' }));
app.use(cookieParser()); 

app.get('/prueba', (req, res) => {
  res.status(200).json({ status: 'OK', project: 'API funcionando' });
});

app.use('/api/missions', missionsRoutes);
app.use('/api/store', storeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/leaderboard', leaderboardRoutes);
app.use('/api/social', socialRoutes);

export default app;
