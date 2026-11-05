import express from 'express';
import cors from 'cors';
import missionsRoutes from './routes/missionsRoutes.js'; // 1. Importas el router
import storeRoutes from './routes/storeRoutes.js'; // Rutas de la tienda

const app = express();

app.use(cors());
app.use(express.json());

app.get('/prueba', (req, res) => {
  res.status(200).json({ status: 'OK', project: 'API funcionando' });
});

app.use('/api/missions', missionsRoutes);
app.use('/api/store', storeRoutes);

export default app;
