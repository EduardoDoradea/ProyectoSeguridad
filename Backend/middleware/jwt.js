import jwt from "jsonwebtoken";
import { pool } from "../baseDatos/configSQL.js";

export const verificarToken = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || typeof authHeader !== "string" || !authHeader.startsWith("Bearer ")) {
        return res.status(401).json({ message: "Acceso denegado. No hay token." });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
        return res.status(401).json({ message: "Formato de token inválido." });
    }

    jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] }, async (err, decoded) => {
        if (err || !decoded?.idUsuario) {
            return res.status(403).json({ message: "Token inválido o expirado." });
        }

        try {
            const resultado = await pool.query(
                'SELECT "idUsuario", email, LOWER(rol) AS rol, activo FROM usuario WHERE "idUsuario" = $1;',
                [decoded.idUsuario]
            );

            const usuarioActual = resultado.rows[0];
            if (!usuarioActual || usuarioActual.activo !== true) {
                return res.status(401).json({ message: "Sesión inválida o usuario deshabilitado." });
            }

            req.user = {
                idUsuario: usuarioActual.idUsuario,
                email: usuarioActual.email,
                rol: usuarioActual.rol
            };
            next();
        } catch (dbErr) {
            console.error("Error al verificar estado de sesión:", dbErr.message);
            return res.status(500).json({ message: "Error interno al validar la sesión." });
        }
    });
};

export const autorizarRoles = (...rolesPermitidos) => (req, res, next) => {
    const rolUsuario = req.user?.rol?.toLowerCase();
    if (!rolUsuario || !rolesPermitidos.includes(rolUsuario)) {
        return res.status(403).json({ error: "No tienes permisos suficientes para realizar esta acción." });
    }
    next();
};
