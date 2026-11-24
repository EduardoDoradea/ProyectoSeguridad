import { Router } from "express";
import { verificarToken } from '../middleware/jwt.js'
import * as controladorUsuario from "../controladores/usuarioControlador.js";

const router = Router();

// Rutas para Cliente
router.post('/registroAdmin', verificarToken, controladorUsuario.registrarUsuario);
router.post('/inicioSesion', controladorUsuario.inicioSesionCliente);

// Rutas para el administrador metodos CRUD de usuarios
router.get('/usuarios', verificarToken, controladorUsuario.getClientes);
router.post('/buscarUsuario', verificarToken, controladorUsuario.getClienteByEmail);
router.put('/actualizarUsuario/:idUsuario', verificarToken, controladorUsuario.putClientes);
router.put('/deshabilitarUsuario/:idUsuario', verificarToken, controladorUsuario.putClienteActivo);

export default router;