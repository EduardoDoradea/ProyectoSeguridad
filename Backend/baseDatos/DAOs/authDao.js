import { pool } from "../configSQL.js";

export const registrarUsuarioCliente = async (registroCliente) => {
    try {
        const { nombre, email, contrasenia, telefono } = registroCliente;

        // Asignar explícitamente rol 'comprador' en minúscula sin devolver el hash de contraseña
        const query = `
            INSERT INTO usuario (nombre, email, contrasenia, telefono, rol) 
            VALUES ($1, $2, $3, $4, 'comprador') 
            RETURNING "idUsuario", nombre, email, telefono, activo, rol;
        `;

        const values = [nombre, email, contrasenia, telefono];
        const resultado = await pool.query(query, values);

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
            SELECT "idUsuario", nombre, email, contrasenia, LOWER(rol) AS rol
            FROM usuario
            WHERE email = $1 AND activo = true;
        `;

        const resultado = await pool.query(query, [email]);
        if (resultado.rowCount === 0) {
            return null;
        }

        return resultado.rows[0];

    } catch (error) {
        console.error("Error crítico en el inicio de sesión cliente:", error.message);
        throw error;
    }
};
