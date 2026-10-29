import express from 'express';
import cors from 'cors';
const app = express();
app.use(cors());
app.use(express.json());
app.get('/prueba', (req, res) => {
    res.status(200).json({ status: 'OK', project: 'API funcionando' });
});
export default app;
//# sourceMappingURL=app.js.map