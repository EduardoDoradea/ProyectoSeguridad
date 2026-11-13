import { Router } from "express";
import * as controladorAuth from "../controladores/authControlador.js";

const router = Router();

// Rutas para Cliente
router.post('/registro', controladorAuth.registrarUsuario);
router.post('/inicioSesion', controladorAuth.inicioSesionCliente);

export default router;