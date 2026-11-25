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

app.set('trust proxy', 'loopback');
app.disable('x-powered-by');
const origenesPermitidos = [
    'http://localhost',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
    'http://127.0.0.1:5500',
    process.env.FRONTEND_URL // ej: http://192.168.x.x (sin barra "/" al final)
].filter(Boolean);

app.use(cors({
    origin: (origin, callback) => {
        if (!origin || origenesPermitidos.includes(origin)) {
            return callback(null, true);
        }
        callback(new Error('Origen no permitido por CORS'));
    }
}));

app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    next();
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Imágenes subidas
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Bloquear acceso a archivos de configuración dentro de Frontend/
app.use((req, res, next) => {
    const bloqueados = /^\/(package\.json|package-lock\.json|pnpm-lock\.yaml|\.gitignore)/i;
    if (bloqueados.test(req.path)) {
        return res.status(404).end();
    }
    next();
});

// Servir los archivos estáticos del Frontend (sin exponer dotfiles)
app.use(express.static(path.join(__dirname, '../Frontend'), { dotfiles: 'ignore' }));

app.get('/', (req, res) => {
    res.redirect('/index/index.html');
});

// Rutas de la API
app.use('/api/auth', authRuta);
app.use('/api/usuario', usuarioRuta);
app.use('/api/producto', productoRuta);
app.use('/api/factura', facturaRuta);

// Manejador global de errores sin filtrar detalles internos
app.use((err, req, res, next) => {
    if (err?.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: "El archivo es demasiado grande. El límite máximo es 2MB." });
    }
    if (err?.name === 'MulterError' || err?.message?.includes('Formato no válido')) {
        return res.status(400).json({ error: "Archivo no válido. Solo se permiten imágenes JPG, PNG o WEBP." });
    }
    console.error(err);
    return res.status(err?.status || 500).json({ error: "Error interno del servidor." });
});

app.listen(PORT, '0.0.0.0', () => console.log(`Server running at http://0.0.0.0:${PORT}`));