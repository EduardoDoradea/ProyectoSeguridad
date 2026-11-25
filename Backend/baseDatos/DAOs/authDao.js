import { pool } from "../configSQL.js";

export const registrarUsuarioCliente = async (registroCliente) => {
    try {
        const { nombre, email, contrasenia, telefono } = registroCliente;

        const query = `
            INSERT INTO usuario (nombre, email, contrasenia, telefono) 
            VALUES ($1, $2, $3, $4) 
            RETURNING *;
        `;

        const values = [nombre, email, contrasenia, telefono];
        
        if (!contrasenia || contrasenia.length < 8) {
            return res.status(400).json({ error: "La contraseña debe tener al menos 8 caracteres." });
        }
        const resultado = await pool.query(query, values);

        console.log(`Usuario insertado con éxito. Filas afectadas: ${resultado.rowCount}`);

        return resultado.rows[0];

    } catch (error) {
        if (error.code === '23505') {
            const errorDuplicado = new Error("Este carnet ya se encuentra registrado en el sistema.");
            errorDuplicado.status = 409;
            throw errorDuplicado;
        }

        console.error("Error crítico en registrarUsuarioCliente:", error.message);
        throw error;
    }
};
export const inicioSesionCliente = async (sesionCliente) => {
    try {
        const { email } = sesionCliente;

        const query = `
        SELECT "idUsuario", nombre, email, contrasenia, rol
        FROM usuario
        WHERE email = $1 AND activo = true 
        `;

        const values = [email];

        const resultado = await pool.query(query, values);

        if (resultado.rowCount === 0) {
            console.log("Intento de inicio de sesión: Correo no encontrado.");
            return null;
        }

        console.log("Usuario encontrado en la BD. Listo para verificar credenciales.");

        return resultado.rows[0];

    } catch (error) {
        console.error("Error crítico en el inicio de sesion cliente:", error);
        throw error;
    }
};
