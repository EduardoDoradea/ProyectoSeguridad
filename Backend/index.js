// index.js
import express from "express";
import cors from "cors";
import 'dotenv/config';
import usuarioRuta from './rutas/usuarioRuta.js';

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());

app.use(express.json()); 
app.use(express.urlencoded({ extended: true }));

// para mandar a llamar las rutas y sus metodos http
app.use('/api/usuario', usuarioRuta);

app.listen(PORT, () => console.log(`Server running at http://localhost:${PORT}`)
);