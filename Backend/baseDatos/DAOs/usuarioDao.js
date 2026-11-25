import { pool } from "../configSQL.js";

// Consultas de SQL a la Base de datos de login y register de los usuarios en la pag web 

// REGISTRO DE USUARIO CLIENTE/COMPRADOR AUTH

export const registrarUsuarioCliente = async (registroCliente) => {
    try {
        const { nombre, email, contrasenia, telefono, rol } = registroCliente;

        const query = `
            INSERT INTO usuario (nombre, email, contrasenia, telefono, rol) 
            VALUES ($1, $2, $3, $4, COALESCE($5, 'comprador')) 
            RETURNING "idUsuario", nombre, email, telefono, activo, rol;
        `;

        const values = [nombre, email, contrasenia, telefono, rol || null];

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

// FUNCIONES DE MOSTRAR TODOS LOS USUARIOS, ELIMINAR Y BUSCAR UN USUARIO PARA ADMIN
export const mostrarUsuarios = async () => {
    try {
        const query = `SELECT 
        "idUsuario",
        nombre, 
        email,
        telefono,
        activo,
        rol 
        FROM usuario
        WHERE activo = true`;

        const resultado = await pool.query(query);

        console.log(`Usuarios de la base de datos ${resultado.rowCount}`);

        return resultado.rows;

    } catch (error) {
        console.error("Error en mostrar usuarios en la base de datos:", error);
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
            RETURNING "idUsuario", nombre, email, telefono, activo, rol;
        `;

        const values = [
            nombre || null,
            email || null,
            contrasenia || null,
            telefono || null,
            rol || null,
            idUsuario
        ];

        const resultado = await pool.query(query, values);

        console.log(`Usuario actualizado con éxito. Filas afectadas: ${resultado.rowCount}`);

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
            WHERE "idUsuario" = $1 AND rol IN ('comprador', 'vendedor')
            RETURNING "idUsuario", nombre, email, activo, rol;
        `;

        const values = [idUsuario, activo];
        const resultado = await pool.query(query, values);
        
        console.log(`Usuario actualizado con éxito. Filas afectadas: ${resultado.rowCount}`);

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
        rol,
        activo
        FROM usuario
        WHERE email ILIKE $1`;

        const valorBusqueda = `%${email}%`;
        const values = [valorBusqueda];

        const resultado = await pool.query(query, values);

        console.log(`Usuario encontrado con éxito. Filas encontradas: ${resultado.rowCount}`);

        return resultado.rows;

    } catch (error) {
        console.error("Error en buscar usuario en la base de datos:", error);
        throw error;
    }
};