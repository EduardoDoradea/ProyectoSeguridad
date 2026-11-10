// index.js
import express from "express";
import "dotenv/config"; //Para poder usar las variables de entorno
import cors from "cors";
import usuarioRuta from './rutas/usuarioRuta.js';
import productoRuta from './rutas/productoRuta.js';
import facturaRuta from './rutas/facturaRuta.js';

const app = express();
const PORT = process.env.PORT;

app.use(cors());

app.use(express.json()); 
app.use(express.urlencoded({ extended: true }));
app.use('/uploads', express.static('uploads'));

// para mandar a llamar las rutas y sus metodos http
app.use('/api/usuario', usuarioRuta);
app.use('/api/producto', productoRuta);
app.use('/api/factura', facturaRuta);

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`)
);