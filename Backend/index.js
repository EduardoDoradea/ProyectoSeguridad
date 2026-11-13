// index.js
import express from "express";
import "dotenv/config"; //Para poder usar las variables de entorno
import cors from "cors";
import authRuta from './rutas/authRuta.js';
import usuarioRuta from './rutas/usuarioRuta.js';
import productoRuta from './rutas/productoRuta.js';
import facturaRuta from './rutas/facturaRuta.js';

const app = express();
const PORT = process.env.PORT;

app.use(cors());

app.disable('x-powered-by');

app.use((req, res, next) => {

    res.setHeader('X-Content-Type-Options', 'nosniff');

    next();

});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// para mandar a llamar las rutas y sus metodos http
app.use('/api/auth', authRuta);
app.use('/api/usuario', usuarioRuta);
app.use('/api/producto', productoRuta);
app.use('/api/factura', facturaRuta);

// Manejador global para errores de Multer (como el límite de tamaño) u otros errores
app.use((err, req, res, next) => {
    if (err && err.code === 'LIMIT_FILE_SIZE') {
        return res.status(400).json({ error: "El archivo es demasiado grande. El límite máximo es 2MB." });
    }
    if (err) {
        return res.status(400).json({ error: err.message });
    }
    next();
});

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`)
);