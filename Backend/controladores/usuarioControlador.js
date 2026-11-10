import * as usuarioDao from "../baseDatos/DAOs/usuarioDao.js";
import jwt from "jsonwebtoken";
import { hashPassword, comparePassword } from "../utils/hash.js";

// CONTROLADOR DE REGISTRO E INICIO DE SESION DEL CLIENTE 

export const registroCliente = async (req, res) => {
    try {
        console.log("--- DEBUG REGISTRO ---");

        const { contrasenia, ...restoDatos } = req.body;

        console.log("Password recibida del front:", contrasenia);

        const contraseniaHasheada = await hashPassword(contrasenia);

        const registroCliente = {
            ...restoDatos,
            contrasenia: contraseniaHasheada
        };

        await usuarioDao.registrarUsuarioCliente(registroCliente);

        res.status(201).json({ mensaje: "Cliente registrado exitosamente." });

    } catch (error) {
        console.error("Error en registro:", error);
        res.status(500).json({ error: "No se pudo registrar el cliente." });
    }
}

export const inicioSesionCliente = async (req, res) => {
    try {
        console.log("--- DEBUG INICIO DE SESION ---");

        const { email, contrasenia } = req.body;

        console.log("Email recibido del front:", email);
        console.log("Password recibida del front:", contrasenia);

        const clienteEncontrado = await usuarioDao.inicioSesionCliente({ email });

        if (!clienteEncontrado) {
            return res.status(404).json({
                message: "Cliente no encontrado. "
            });
        }

        const esValida = await comparePassword(contrasenia, clienteEncontrado.contrasenia);

        if (esValida) {

            //creacion del token con el email y el rol 
            const jsonWebToken = jwt.sign(
                { idUsuario: clienteEncontrado.idUsuario, email: clienteEncontrado.email, rol: clienteEncontrado.rol },
                process.env.JWT_SECRET,
                { expiresIn: "1h" }
            );

            return res.status(200).json({
                message: "Login exitoso ",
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
}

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

        const { contrasenia, ...restoDatos } = req.body;

        console.log("--- DEBUG ACTUALIZAR CLIENTES ---", { idUsuario, ...req.body });

        const actualizarCliente = {
            idUsuario, 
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

        res.status(200).json({ 
            mensaje: "Usuario actualizado exitosamente.", 
            usuario: usuarioActualizado 
        });

    } catch (error) {
        console.error("Error en actualizar usuario:", error);
        res.status(500).json({ error: "No se pudo actualizar el usuario." });
    }
};

export const deleteCliente = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para eliminar el usuario." });
        }

        const { email } = req.body;
        console.log("Email recibido del front:", email);

        console.log("--- DEBUG ELIMINAR CLIENTE ---");

        const usuarioEliminado = await usuarioDao.eliminarUsuario({ email });

        res.status(200).json({
            mensaje: "Usuario eliminado exitosamente.",
            usuarioEliminado
        });

    } catch (error) {
        console.error("Error en eliminar usuario:", error);
        res.status(500).json({ error: "No se pudo encontrar el usuario para eliminar." });
    }
}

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
