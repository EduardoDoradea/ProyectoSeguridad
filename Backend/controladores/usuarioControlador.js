import * as usuarioDao from "../baseDatos/DAOs/usuarioDao.js";
import jwt from "jsonwebtoken";

// CONTROLADOR DE REGISTRO E INICIO DE SESION DEL CLIENTE 

export const registroCliente = async (req, res) => {
    try {
        console.log("--- DEBUG REGISTRO ---");

        const { contrasenia, ...restoDatos } = req.body;

        console.log("Password recibida del front:", contrasenia);

        const registroCliente = {
            ...restoDatos,
            contrasenia: contrasenia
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

        if (contrasenia === clienteEncontrado.contrasenia) {

            //creacion del token con el email y el rol 
            const jsonWebToken = jwt.sign(
                { email: clienteEncontrado.email, rol: clienteEncontrado.rol },
                process.env.JWT_SECRET,
                { expiresIn: "8h" }
            );

            return res.status(200).json({
                message: "Contraseña valida, con nombre y rol de: " + clienteEncontrado.nombre + " " + clienteEncontrado.rol,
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