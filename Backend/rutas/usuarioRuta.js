import { Router } from "express";
import * as controladorUsuario from "../controladores/usuarioControlador.js";

const router = Router();

// Rutas para Cliente
router.post('/registro', controladorUsuario.registroCliente);
router.post('/inicioSesion', controladorUsuario.inicioSesionCliente);

export default router;