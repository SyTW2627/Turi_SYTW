import express from 'express';
import cors from 'cors';
import missionsRoutes from './routes/missionsRoutes.js'; // 1. Importas el router

const app = express();

app.use(cors());
app.use(express.json());

app.get('/prueba', (req, res) => {
  res.status(200).json({ status: 'OK', project: 'API funcionando' });
});

app.use('/api/missions', missionsRoutes);

export default app;