import * as usuarioDao from "../baseDatos/DAOs/usuarioDao.js";
import { hashPassword } from "../utils/hash.js";
import { validarFormatoUCA } from "../utils/validacionCorreo.js";

const ROLES_PERMITIDOS = ["comprador", "vendedor", "admin"];
const REGEX_ID_POSITIVO = /^[1-9]\d*$/;

export const registrarUsuario = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            return res.status(403).json({ error: "No tienes permisos para registrar usuarios desde el panel." });
        }

        const { nombre, email, contrasenia, telefono, rol } = req.body || {};

        if (
            !nombre || !email || !contrasenia ||
            typeof nombre !== "string" ||
            typeof email !== "string" ||
            typeof contrasenia !== "string"
        ) {
            return res.status(400).json({ error: "Nombre, correo y contraseña válidos son obligatorios." });
        }

        const nombreLimpio = nombre.trim();
        const emailLimpio = email.trim();
        const telefonoLimpio = typeof telefono === "string" && telefono.trim() !== "" ? telefono.trim() : null;

        if (nombreLimpio.length < 3 || nombreLimpio.length > 150) {
            return res.status(400).json({ error: "El nombre debe tener entre 3 y 150 caracteres." });
        }

        if (contrasenia.length < 8 || Buffer.byteLength(contrasenia, "utf8") > 72) {
            return res.status(400).json({ error: "La contraseña debe tener entre 8 y 72 caracteres." });
        }

        if (telefonoLimpio !== null && !/^\d{4}-\d{4}$/.test(telefonoLimpio)) {
            return res.status(400).json({ error: "El teléfono debe cumplir el formato 0000-0000." });
        }

        const rolAsignado = typeof rol === "string" && rol.trim() !== "" ? rol.trim().toLowerCase() : "comprador";
        if (!ROLES_PERMITIDOS.includes(rolAsignado)) {
            return res.status(400).json({ error: "Rol inválido. Debe ser comprador, vendedor o admin." });
        }

        const validacionCorreo = validarFormatoUCA(emailLimpio);
        if (!validacionCorreo.valido) {
            return res.status(400).json({ error: validacionCorreo.mensaje });
        }

        const contraseniaHasheada = await hashPassword(contrasenia);

        const usuarioCreado = await usuarioDao.registrarUsuarioCliente({
            nombre: nombreLimpio,
            email: emailLimpio,
            contrasenia: contraseniaHasheada,
            telefono: telefonoLimpio,
            rol: rolAsignado
        });

        res.status(201).json({
            mensaje: "Usuario registrado exitosamente.",
            usuario: usuarioCreado
        });

    } catch (error) {
        if (error.status === 409) {
            return res.status(409).json({ error: error.message });
        }

        console.error("Error en el registro de usuario por admin:", error.message);
        res.status(500).json({ error: "Error interno al intentar registrar al usuario." });
    }
};

export const getClientes = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para ver los usuarios." });
        }

        const usuarios = await usuarioDao.mostrarUsuarios();
        res.status(200).json({ mensaje: "Usuarios encontrados exitosamente.", usuarios });

    } catch (error) {
        console.error("Error en encontrar usuarios:", error.message);
        res.status(500).json({ error: "No se pudo encontrar los usuarios." });
    }
};

export const putClientes = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para modificar usuarios." });
        }

        const { idUsuario } = req.params;
        if (!REGEX_ID_POSITIVO.test(String(idUsuario || ""))) {
            return res.status(400).json({ error: "ID de usuario inválido." });
        }

        const { nombre, email, contrasenia, telefono, rol } = req.body || {};

        const usuarioObjetivo = await usuarioDao.obtenerUsuarioPorId(idUsuario);
        if (!usuarioObjetivo) {
            return res.status(404).json({ error: "Usuario no encontrado." });
        }

        // Impedir que un administrador altere, degrade o cambie la contraseña de otro administrador distinto
        const esOtroAdmin =
            String(usuarioObjetivo.rol || "").toLowerCase() === "admin" &&
            String(usuarioObjetivo.idUsuario) !== String(req.user.idUsuario);

        if (esOtroAdmin) {
            return res.status(403).json({ error: "No se permite modificar la cuenta de otro administrador." });
        }

        let nombreLimpio = null;
        if (nombre !== undefined && nombre !== null && String(nombre).trim() !== "") {
            if (typeof nombre !== "string" || nombre.trim().length < 3 || nombre.trim().length > 150) {
                return res.status(400).json({ error: "El nombre debe tener entre 3 y 150 caracteres." });
            }
            nombreLimpio = nombre.trim();
        }

        let emailLimpio = null;
        if (email !== undefined && email !== null && String(email).trim() !== "") {
            if (typeof email !== "string") {
                return res.status(400).json({ error: "Correo inválido." });
            }
            emailLimpio = email.trim();
            const validacionCorreo = validarFormatoUCA(emailLimpio);
            if (!validacionCorreo.valido) {
                return res.status(400).json({ error: validacionCorreo.mensaje });
            }
        }

        let telefonoLimpio = null;
        if (telefono !== undefined && telefono !== null && String(telefono).trim() !== "") {
            if (typeof telefono !== "string" || !/^\d{4}-\d{4}$/.test(telefono.trim())) {
                return res.status(400).json({ error: "El teléfono debe cumplir el formato 0000-0000." });
            }
            telefonoLimpio = telefono.trim();
        }

        let rolLimpio = null;
        if (rol !== undefined && rol !== null && String(rol).trim() !== "") {
            if (typeof rol !== "string" || !ROLES_PERMITIDOS.includes(rol.trim().toLowerCase())) {
                return res.status(400).json({ error: "Rol inválido. Debe ser comprador, vendedor o admin." });
            }
            rolLimpio = rol.trim().toLowerCase();
        }

        let contraseniaHasheada = null;
        if (contrasenia !== undefined && contrasenia !== null && contrasenia !== "") {
            if (typeof contrasenia !== "string" || contrasenia.length < 8 || Buffer.byteLength(contrasenia, "utf8") > 72) {
                return res.status(400).json({ error: "La contraseña debe tener entre 8 y 72 caracteres." });
            }
            contraseniaHasheada = await hashPassword(contrasenia);
        }

        const usuarioActualizado = await usuarioDao.actualizarUsuario({
            idUsuario,
            nombre: nombreLimpio,
            email: emailLimpio,
            contrasenia: contraseniaHasheada,
            telefono: telefonoLimpio,
            rol: rolLimpio
        });

        if (!usuarioActualizado) {
            return res.status(404).json({ error: "Usuario no encontrado." });
        }

        res.status(200).json({
            mensaje: "Usuario actualizado exitosamente.",
            usuario: usuarioActualizado
        });

    } catch (error) {
        if (error.status === 409 || error.code === '23505') {
            return res.status(409).json({ error: "Este carnet ya está registrado a nombre de otro usuario." });
        }

        console.error("Error en actualizar usuario:", error.message);
        res.status(500).json({ error: "No se pudo actualizar el usuario." });
    }
};

export const putClienteActivo = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para actualizar el estado del usuario." });
        }

        const { idUsuario } = req.params;
        if (!REGEX_ID_POSITIVO.test(String(idUsuario || ""))) {
            return res.status(400).json({ error: "ID de usuario inválido." });
        }

        const { activo } = req.body || {};
        if (typeof activo !== "boolean") {
            return res.status(400).json({ error: "Se espera un valor booleano (true o false) para el campo activo." });
        }

        const usuarioDeshabilitado = await usuarioDao.deshabilitarUsuario({ idUsuario, activo });

        if (!usuarioDeshabilitado) {
            return res.status(404).json({ error: "Usuario no encontrado o es un administrador que no puede ser deshabilitado." });
        }

        res.status(200).json({
            mensaje: "Estado del usuario actualizado exitosamente.",
            usuarioDeshabilitado
        });

    } catch (error) {
        console.error("Error en deshabilitar usuario:", error.message);
        res.status(500).json({ error: "No se pudo actualizar el estado del usuario." });
    }
};

export const getClienteByEmail = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para buscar el usuario." });
        }

        const { email } = req.body || {};
        if (!email || typeof email !== "string" || email.trim().length === 0 || email.length > 100) {
            return res.status(400).json({ error: "Criterio de búsqueda inválido." });
        }

        const usuarioEmail = await usuarioDao.buscarUsuario({ email: email.trim() });

        res.status(200).json({
            mensaje: "Usuario encontrado exitosamente.",
            usuarioEmail: usuarioEmail
        });

    } catch (error) {
        console.error("Error en encontrar usuarios:", error.message);
        res.status(500).json({ error: "No se pudo encontrar el usuario." });
    }
};
