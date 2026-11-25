import * as usuarioDao from "../baseDatos/DAOs/usuarioDao.js";
import jwt from "jsonwebtoken";
import { hashPassword, comparePassword } from "../utils/hash.js";
import { validarFormatoUCA } from "../utils/validacionCorreo.js";

// CONTROLADOR DE REGISTRO E INICIO DE SESION DEL CLIENTE 

export const registrarUsuario = async (req, res) => {
    try {
        // 1. Validar que solo un administrador pueda crear usuarios con rol desde este endpoint
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes permisos para registrar usuarios desde el panel." });
        }

        const { nombre, email, contrasenia, telefono, rol } = req.body;

        if (!nombre || !email || !contrasenia) {
            return res.status(400).json({ error: "Nombre, correo y contraseña son obligatorios." });
        }

        // 2. Validar que el rol enviado sea uno de los permitidos en la BD
        const rolesPermitidos = ["comprador", "vendedor", "admin"];
        const rolAsignado = rol || "comprador";
        if (!rolesPermitidos.includes(rolAsignado)) {
            return res.status(400).json({ error: "Rol inválido. Debe ser comprador, vendedor o admin." });
        }

        const validacionCorreo = validarFormatoUCA(email);
        if (!validacionCorreo.valido) {
            return res.status(400).json({ error: validacionCorreo.mensaje });
        }

        const contraseniaHasheada = await hashPassword(contrasenia);

        const nuevoCliente = {
            nombre,
            email,
            contrasenia: contraseniaHasheada,
            telefono: telefono || null,
            rol: rolAsignado
        };

        const usuarioCreado = await usuarioDao.registrarUsuarioCliente(nuevoCliente);

        if (usuarioCreado) {
            delete usuarioCreado.contrasenia;
        }

        res.status(201).json({
            mensaje: "Usuario registrado exitosamente.",
            usuario: usuarioCreado
        });

    } catch (error) {
        if (error.status === 409) {
            return res.status(409).json({ error: error.message });
        }

        console.error("Error en el registro de usuario:", error);
        res.status(500).json({ error: "Error interno al intentar registrar al usuario." });
    }
};

export const inicioSesionCliente = async (req, res) => {
    try {
        const { email, contrasenia } = req.body;

        const clienteEncontrado = await usuarioDao.inicioSesionCliente({ email });

        if (!clienteEncontrado) {
            return res.status(404).json({
                message: "Cliente no encontrado."
            });
        }

        const esValida = await comparePassword(contrasenia, clienteEncontrado.contrasenia);

        if (esValida) {
            const jsonWebToken = jwt.sign(
                { idUsuario: clienteEncontrado.idUsuario, email: clienteEncontrado.email, rol: clienteEncontrado.rol },
                process.env.JWT_SECRET,
                { expiresIn: "1h" }
            );

            return res.status(200).json({
                message: "Login exitoso",
                rol: clienteEncontrado.rol,
                nombre: clienteEncontrado.nombre,
                token: jsonWebToken
            });
        } else {
            return res.status(401).json({ message: "Contraseña incorrecta." });
        }

    } catch (error) {
        console.error("Error en el login backend:", error);
        res.status(500).json({ message: "Error en el servidor al iniciar sesión." });
    }
};

// CONTROLADORES DE USUARIO MOSTRAR TODOS, ELIMINAR Y BUSCAR USUARIOS ESTO ES PARA EL ADMINISTRADOR DEL SISTEMA

export const getClientes = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para ver los usuarios." });
        }

        console.log("--- DEBUG MOSTRAR CLIENTES ---");

        const usuarios = await usuarioDao.mostrarUsuarios();

        res.status(200).json({ mensaje: "Usuarios encontrados exitosamente.", usuarios });

    } catch (error) {
        console.error("Error en encontrar usuarios:", error);
        res.status(500).json({ error: "No se pudo encontrar los usuarios." });
    }
};

export const putClientes = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para modificar usuarios." });
        }

        const { idUsuario } = req.params;

        const { contrasenia, email, ...restoDatos } = req.body;

        console.log("--- DEBUG ACTUALIZAR CLIENTES ---", { idUsuario, ...req.body });

        if (email) {
            const validacionCorreo = validarFormatoUCA(email);
            if (!validacionCorreo.valido) {
                return res.status(400).json({ error: validacionCorreo.mensaje });
            }
        }

        const actualizarCliente = {
            idUsuario,
            email,
            ...restoDatos
        };

        if (contrasenia) {
            actualizarCliente.contrasenia = await hashPassword(contrasenia);
        } else {
            actualizarCliente.contrasenia = null;
        }

        const usuarioActualizado = await usuarioDao.actualizarUsuario(actualizarCliente);

        if (!usuarioActualizado) {
            return res.status(404).json({ error: "Usuario no encontrado." });
        }

        delete usuarioActualizado.contrasenia;

        res.status(200).json({
            mensaje: "Usuario actualizado exitosamente.",
            usuario: usuarioActualizado
        });

    } catch (error) {
        if (error.status === 409 || error.code === '23505') {
            return res.status(409).json({ error: "Este carnet ya está registrado a nombre de otro usuario." });
        }

        console.error("Error en actualizar usuario:", error);
        res.status(500).json({ error: "No se pudo actualizar el usuario." });
    }
};

export const putClienteActivo = async (req, res) => {
    try {
        // 1. Validamos que quien ejecuta la acción sea el Admin
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para actualizar el estado del usuario." });
        }

        const { idUsuario } = req.params;
        const { activo } = req.body;
        
        console.log("Datos recibidos del front - idUsuario:", idUsuario, "Activo:", activo);

        if (typeof activo !== "boolean") {
            return res.status(400).json({ error: "Se espera un valor booleano (true o false) para el campo activo." });
        }

        console.log("--- DEBUG ACTUALIZAR ESTADO CLIENTE ---");

        // 2. Ejecutamos el DAO (la base de datos se encarga de rechazar si es admin)
        const usuarioDeshabilitado = await usuarioDao.deshabilitarUsuario({ idUsuario, activo });

        if (!usuarioDeshabilitado) {
            return res.status(404).json({ error: "Usuario no encontrado o es un administrador que no puede ser deshabilitado." });
        }

        res.status(200).json({
            mensaje: "Estado del usuario actualizado exitosamente.",
            usuarioDeshabilitado
        });

    } catch (error) {
        console.error("Error en deshabilitar usuario:", error);
        res.status(500).json({ error: "No se pudo actualizar el estado del usuario." });
    }
};

export const getClienteByEmail = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para buscar el usuario." });
        }

        const { email } = req.body;
        console.log("Email recibido del front:", email);

        console.log("--- DEBUG BUSCAR CLIENTE ---");

        const usuarioEmail = await usuarioDao.buscarUsuario({ email });

        if (!usuarioEmail) {
            return res.status(404).json({ error: "Usuario no encontrado." });
        }

        res.status(200).json({
            mensaje: "Usuario encontrado exitosamente.",
            usuarioEmail: usuarioEmail
        });

    } catch (error) {
        console.error("Error en encontrar usuarios:", error);
        res.status(500).json({ error: "No se pudo encontrar el usuario." });
    }
}
