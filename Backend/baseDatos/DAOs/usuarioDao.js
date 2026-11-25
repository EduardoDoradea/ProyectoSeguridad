import { pool } from "../configSQL.js";

const escaparLike = (texto) => String(texto).replace(/[\\%_]/g, "\\$&");

export const registrarUsuarioCliente = async (registroCliente) => {
    try {
        const { nombre, email, contrasenia, telefono, rol } = registroCliente;

        const query = `
            INSERT INTO usuario (nombre, email, contrasenia, telefono, rol) 
            VALUES ($1, $2, $3, $4, COALESCE($5, 'comprador')) 
            RETURNING "idUsuario", nombre, email, telefono, activo, LOWER(rol) AS rol;
        `;

        const values = [nombre, email, contrasenia, telefono, rol ? rol.toLowerCase() : null];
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

export const obtenerUsuarioPorId = async (idUsuario) => {
    const resultado = await pool.query(
        'SELECT "idUsuario", nombre, email, telefono, activo, LOWER(rol) AS rol FROM usuario WHERE "idUsuario" = $1;',
        [idUsuario]
    );
    return resultado.rows[0] || null;
};

export const mostrarUsuarios = async () => {
    try {
        const query = `
            SELECT 
                "idUsuario",
                nombre, 
                email,
                telefono,
                activo,
                LOWER(rol) AS rol
            FROM usuario
            WHERE activo = true
            ORDER BY "idUsuario" ASC;
        `;

        const resultado = await pool.query(query);
        return resultado.rows;

    } catch (error) {
        console.error("Error en mostrar usuarios en la base de datos:", error.message);
        throw error;
    }
};

export const actualizarUsuario = async (cliente) => {
    try {
        const { idUsuario, nombre, email, contrasenia, telefono, rol } = cliente;

        const query = `
            UPDATE usuario 
            SET 
                nombre = COALESCE($1, nombre),
                email = COALESCE($2, email),
                contrasenia = COALESCE($3, contrasenia),
                telefono = COALESCE($4, telefono),
                rol = COALESCE($5, rol)
            WHERE "idUsuario" = $6 AND activo = true
            RETURNING "idUsuario", nombre, email, telefono, activo, LOWER(rol) AS rol;
        `;

        const values = [
            nombre || null,
            email || null,
            contrasenia || null,
            telefono || null,
            rol ? rol.toLowerCase() : null,
            idUsuario
        ];

        const resultado = await pool.query(query, values);
        return resultado.rows[0];

    } catch (error) {
        console.error("Error crítico en actualizarUsuario:", error.message);
        throw error;
    }
};

export const deshabilitarUsuario = async ({ idUsuario, activo }) => {
    try {
        const query = `
            UPDATE usuario
            SET activo = $2
            WHERE "idUsuario" = $1 AND LOWER(rol) IN ('comprador', 'vendedor')
            RETURNING "idUsuario", nombre, email, activo, LOWER(rol) AS rol;
        `;

        const resultado = await pool.query(query, [idUsuario, activo]);
        return resultado.rows[0];
    } catch (error) {
        console.error("Error crítico en deshabilitar el usuario:", error.message);
        throw error;
    }
};

export const buscarUsuario = async (correoUsuario) => {
    try {
        const { email } = correoUsuario;

        const query = `
            SELECT 
                "idUsuario",
                nombre, 
                email, 
                telefono, 
                LOWER(rol) AS rol,
                activo
            FROM usuario
            WHERE email ILIKE $1 ESCAPE '\\';
        `;

        const valorBusqueda = `%${escaparLike(email)}%`;
        const resultado = await pool.query(query, [valorBusqueda]);

        return resultado.rows;

    } catch (error) {
        console.error("Error en buscar usuario en la base de datos:", error.message);
        throw error;
    }
};
