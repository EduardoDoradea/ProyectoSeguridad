import express from "express";
import "dotenv/config";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import authRuta from './rutas/authRuta.js';
import usuarioRuta from './rutas/usuarioRuta.js';
import productoRuta from './rutas/productoRuta.js';
import facturaRuta from './rutas/facturaRuta.js';

if (!process.env.JWT_SECRET) {
    console.error("Error crítico: JWT_SECRET no está configurado en el entorno.");
    process.exit(1);
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 3000;

// Confiar únicamente en encabezados X-Forwarded-For provenientes del proxy local (Nginx en 127.0.0.1)
app.set('trust proxy', 'loopback');
app.disable('x-powered-by');

// Restringir CORS (mismo origen por defecto; configurable vía CORS_ORIGIN si se requiere)
app.use(cors({
    origin: process.env.CORS_ORIGIN || false,
    methods: ['GET', 'POST', 'PUT'],
    allowedHeaders: ['Content-Type', 'Authorization']
}));

// Cabeceras nativas de seguridad HTTP
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'geolocation=(), microphone=(), camera=()');
    next();
});

app.use(express.json({ limit: '16kb' }));
app.use(express.urlencoded({ extended: true, limit: '16kb' }));

// Aislar archivos subidos para impedir ejecución de contenido activo (incluso si se accede directo al puerto 3000)
app.use('/uploads', (req, res, next) => {
    res.setHeader('Content-Security-Policy', "default-src 'none'; sandbox");
    next();
}, express.static(path.join(__dirname, 'uploads'), { dotfiles: 'deny' }));

// Bloquear exposición pública de manifiestos de dependencias del Frontend
app.use((req, res, next) => {
    const ruta = req.path.toLowerCase();
    if (
        ruta === '/package.json' ||
        ruta === '/package-lock.json' ||
        ruta === '/pnpm-lock.yaml' ||
        ruta.endsWith('.yaml') ||
        ruta.endsWith('.lock')
    ) {
        return res.status(404).end();
    }
    next();
});

// Servir los archivos estáticos del Frontend
app.use(express.static(path.join(__dirname, '../Frontend'), { dotfiles: 'deny' }));
app.get('/', (req, res) => {
    res.redirect('/index/index.html');
});

// Rutas de la API
app.use('/api/auth', authRuta);
app.use('/api/usuario', usuarioRuta);
app.use('/api/producto', productoRuta);
app.use('/api/factura', facturaRuta);

// Manejador global de errores sin filtrar detalles internos del servidor
app.use((err, req, res, next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: "El archivo es demasiado grande. El límite máximo es 2MB." });
    }
    if (err && err.code && String(err.code).startsWith('LIMIT_')) {
        return res.status(400).json({ error: "Solicitud de archivo inválida." });
    }
    if (err && err.message === 'FORMATO_IMAGEN_INVALIDO') {
        return res.status(400).json({ error: "Formato no válido. Solo se permiten archivos PNG y JPG." });
    }
    if (err instanceof SyntaxError && 'body' in err) {
        return res.status(400).json({ error: "Formato JSON inválido." });
    }
    if (err) {
        console.error("Error interno controlado:", err.message);
        return res.status(500).json({ error: "Error interno al procesar la solicitud." });
    }
    next();
});

// VULNERABILIDAD INTENCIONAL V2: Escucha en todas las interfaces (0.0.0.0:3000)
app.listen(PORT, '0.0.0.0', () => console.log(`Server running at http://0.0.0.0:${PORT}`));
