import * as authDao from "../baseDatos/DAOs/authDao.js";
import jwt from "jsonwebtoken";
import { hashPassword, comparePassword } from "../utils/hash.js";
import { validarFormatoUCA } from "../utils/validacionCorreo.js";

// Hash dummy con el mismo coste ($2a$06$) para garantizar validación en tiempo constante (Mitigación H-02)
const DUMMY_HASH = "$2a$06$p4B2YGMDPImpAPGQJPp1oe51ZGdJzihS/HiTewdPAZW/0wKTdepCm";

// Rate limiter en memoria exclusivo para /api/auth/registro (Mitigación H-03: máx 3 por hora por IP)
const registroIntentosPorIP = new Map();
const VENTANA_REGISTRO_MS = 60 * 60 * 1000;
const MAX_REGISTROS_POR_IP = 3;
const MAX_IPS_EN_MEMORIA = 5000;

const limpiarIntentosExpirados = (ahora) => {
    for (const [ip, datos] of registroIntentosPorIP.entries()) {
        if (ahora > datos.reinicio) {
            registroIntentosPorIP.delete(ip);
        }
    }
};

export const registrarUsuario = async (req, res) => {
    try {
        const ipCliente = req.ip || req.socket?.remoteAddress || "desconocida";
        const ahora = Date.now();

        if (registroIntentosPorIP.size >= MAX_IPS_EN_MEMORIA) {
            limpiarIntentosExpirados(ahora);
        }

        const registroIP = registroIntentosPorIP.get(ipCliente) || { conteo: 0, reinicio: ahora + VENTANA_REGISTRO_MS };

        if (ahora > registroIP.reinicio) {
            registroIP.conteo = 0;
            registroIP.reinicio = ahora + VENTANA_REGISTRO_MS;
        }

        registroIP.conteo += 1;
        registroIntentosPorIP.set(ipCliente, registroIP);

        if (registroIP.conteo > MAX_REGISTROS_POR_IP) {
            return res.status(429).json({ error: "Límite de registros alcanzado. Intente más tarde." });
        }

        const { nombre, email, contrasenia, telefono } = req.body || {};

        if (
            !nombre || !email || !contrasenia ||
            typeof nombre !== "string" ||
            typeof email !== "string" ||
            typeof contrasenia !== "string"
        ) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const nombreLimpio = nombre.trim();
        const emailLimpio = email.trim();
        const telefonoLimpio = typeof telefono === "string" && telefono.trim() !== "" ? telefono.trim() : null;

        // Validar longitudes de nombre, contraseña (8 a 72 bytes de bcrypt) y formato de teléfono opcional
        if (
            nombreLimpio.length < 3 ||
            nombreLimpio.length > 150 ||
            contrasenia.length < 8 ||
            Buffer.byteLength(contrasenia, "utf8") > 72 ||
            (telefonoLimpio !== null && !/^\d{4}-\d{4}$/.test(telefonoLimpio))
        ) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const validacionCorreo = validarFormatoUCA(emailLimpio);
        if (!validacionCorreo.valido) {
            // Respuesta genérica para no filtrar reglas de negocio (Mitigación H-06)
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const contraseniaHasheada = await hashPassword(contrasenia);

        const nuevoCliente = {
            nombre: nombreLimpio,
            email: emailLimpio,
            contrasenia: contraseniaHasheada,
            telefono: telefonoLimpio
        };

        const usuarioCreado = await authDao.registrarUsuarioCliente(nuevoCliente);

        res.status(201).json({
            mensaje: "Usuario registrado exitosamente.",
            usuario: usuarioCreado
        });

    } catch (error) {
        if (error.status === 409) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        console.error("Error en el registro de usuario:", error.message);
        res.status(500).json({ error: "Error interno al procesar la solicitud." });
    }
};

// VULNERABILIDAD INTENCIONAL V1 (H-01 / CWE-307): Sin rate-limiting en inicio de sesión
export const inicioSesionCliente = async (req, res) => {
    try {
        const { email, contrasenia } = req.body || {};

        const emailTexto = typeof email === "string" ? email.trim() : "";
        const passTexto = typeof contrasenia === "string" ? contrasenia : "";

        const clienteEncontrado = emailTexto
            ? await authDao.inicioSesionCliente({ email: emailTexto })
            : null;

        // Mitigación H-02: Ejecutar siempre bcrypt (con DUMMY_HASH si el correo no existe)
        // y devolver el mismo código HTTP 401 y mensaje genérico (Mitigación H-06)
        const hashParaComparar = clienteEncontrado ? clienteEncontrado.contrasenia : DUMMY_HASH;
        const esValida = await comparePassword(passTexto, hashParaComparar);

        if (!clienteEncontrado || !esValida) {
            return res.status(401).json({ message: "Credenciales inválidas." });
        }

        const rolNormalizado = String(clienteEncontrado.rol || "comprador").toLowerCase();

        const jsonWebToken = jwt.sign(
            { idUsuario: clienteEncontrado.idUsuario, email: clienteEncontrado.email, rol: rolNormalizado },
            process.env.JWT_SECRET,
            { algorithm: "HS256", expiresIn: "1h" }
        );

        return res.status(200).json({
            message: "Login exitoso",
            rol: rolNormalizado,
            nombre: clienteEncontrado.nombre,
            token: jsonWebToken
        });

    } catch (error) {
        console.error("Error en el login backend:", error.message);
        res.status(500).json({ message: "Error en el servidor al iniciar sesión." });
    }
};
