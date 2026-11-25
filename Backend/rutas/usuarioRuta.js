import { Router } from "express";
import { verificarToken, autorizarRoles } from '../middleware/jwt.js';
import * as controladorUsuario from "../controladores/usuarioControlador.js";

const router = Router();

// Rutas exclusivas para el administrador (CRUD de usuarios)
router.post('/registroAdmin', verificarToken, autorizarRoles('admin'), controladorUsuario.registrarUsuario);
router.get('/usuarios', verificarToken, autorizarRoles('admin'), controladorUsuario.getClientes);
router.post('/buscarUsuario', verificarToken, autorizarRoles('admin'), controladorUsuario.getClienteByEmail);
router.put('/actualizarUsuario/:idUsuario', verificarToken, autorizarRoles('admin'), controladorUsuario.putClientes);
router.put('/deshabilitarUsuario/:idUsuario', verificarToken, autorizarRoles('admin'), controladorUsuario.putClienteActivo);

export default router;
