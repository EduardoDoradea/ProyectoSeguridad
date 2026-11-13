import * as authDao from "../baseDatos/DAOs/authDao.js";
import jwt from "jsonwebtoken";
import { hashPassword, comparePassword } from "../utils/hash.js";
import { validarFormatoUCA } from "../utils/validacionCorreo.js";

// CONTROLADOR DE REGISTRO E INICIO DE SESION DEL CLIENTE 

export const registrarUsuario = async (req, res) => {
    try {
        const { nombre, email, contrasenia, telefono } = req.body;

        if (!nombre || !email || !contrasenia) {
            return res.status(400).json({ error: "Nombre, correo y contraseña son obligatorios." });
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
            telefono: telefono || null
        };

        const usuarioCreado = await authDao.registrarUsuarioCliente(nuevoCliente);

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
        console.log("--- DEBUG INICIO DE SESION ---");

        const { email, contrasenia } = req.body;

        console.log("Email recibido del front:", email);
        console.log("Password recibida del front:", contrasenia);

        const clienteEncontrado = await authDao.inicioSesionCliente({ email });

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