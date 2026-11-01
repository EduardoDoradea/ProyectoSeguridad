// index.js
import express from "express";
import cors from "cors";
import usuarioRuta from './rutas/usuarioRuta.js';
import productoRuta from './rutas/productoRuta.js';

const app = express();
const PORT = process.env.PORT;

app.use(cors());

app.use(express.json()); 
app.use(express.urlencoded({ extended: true }));

// para mandar a llamar las rutas y sus metodos http
app.use('/api/usuario', usuarioRuta);
app.use('/api/producto', productoRuta);

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`)
);