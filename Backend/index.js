import express from "express";
import "dotenv/config";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import authRuta from './rutas/authRuta.js';
import usuarioRuta from './rutas/usuarioRuta.js';
import productoRuta from './rutas/productoRuta.js';
import facturaRuta from './rutas/facturaRuta.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.disable('x-powered-by');

app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Servir los archivos estáticos del Frontend
app.use(express.static(path.join(__dirname, '../Frontend')));
app.get('/', (req, res) => {
    res.redirect('/index/index.html');
});

// Rutas de la API
app.use('/api/auth', authRuta);
app.use('/api/usuario', usuarioRuta);
app.use('/api/producto', productoRuta);
app.use('/api/factura', facturaRuta);

// Manejador global para errores de Multer u otros errores
app.use((err, req, res, next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: "El archivo es demasiado grande. El límite máximo es 2MB." });
    }
    if (err) {
        return res.status(400).json({ error: err.message });
    }
    next();
});

app.listen(PORT, '0.0.0.0', () => console.log(`Server running at http://0.0.0.0:${PORT}`));
