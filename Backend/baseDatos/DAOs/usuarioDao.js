import { pool } from "../configSQL.js";

// Consultas de SQL a la Base de datos de login y register de los usuarios en la pag web 

// REGISTRO DE USUARIO CLIENTE/COMPRADOR

export const registrarUsuarioCliente = async (registroCliente) => {
    try {
        const { nombre, email, contrasenia, telefono } = registroCliente;
        const rol = "cliente";

        const query = `
            INSERT INTO usuario (nombre, email, contrasenia, telefono, rol) 
            VALUES ($1, $2, $3, $4, $5) 
            RETURNING *;
        `;

        const values = [nombre, email, contrasenia, telefono, rol];
        // OJO FALTA HASHEAR LA CONTRASENIA DEL USUARIO HAY QUE PREGUNTAR SI SE PUEDE UTILIZAR BYCRIPT O CRYPTO

        const resultado = await pool.query(query, values);

        console.log(`Usuario insertado con éxito. Filas afectadas: ${resultado.rowCount}`);

        return resultado.rows[0];

    } catch (error) {
        console.error("Error crítico en registrarUsuario:", error.message);
        throw error;
    }
};

export const inicioSesionCliente = async (sesionCliente) => {
    try {
        const { email } = sesionCliente;

        const query = `
        SELECT nombre, email, contrasenia, rol
        FROM usuario
        WHERE email = $1
        `;
        // EN EL CONTROLADOR REALIZAR LA RESPECTIVA VERIFICACION 
        // POR MEDIO DEL HASH DE LA CONTRASENIA

        const values = [email];

        const resultado = await pool.query(query, values);

        if (resultado.rowCount === 0) {
            console.log("Intento de inicio de sesión: Correo no encontrado.");
            return null;
        }

        console.log("Usuario encontrado en la BD. Listo para verificar credenciales.");

        // ESTO NO ESTA HASHEADO COMPRUEBA LA CONTRASENIA EN TEXTO PLANO BASICAMENTE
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
        nombre, 
        email,
        telefono, 
        rol 
        FROM usuario`;

        const resultado = await pool.query(query);

        console.log(`Usuarios de la base de datos ${resultado.rowCount}`);

        return resultado.rows;

    } catch (error) {
        console.error("Error en mostrar usuarios en la base de datos:", error);
        throw error;
    }
};

export const eliminarUsuario = async (correoUsuario) => {
    try {
        const { email } = correoUsuario;

        const query = `
        DELETE FROM usuario
        WHERE email = $1`;

        const values = [email];

        const resultado = await pool.query(query, values);

        console.log(`Usuario eliminado con éxito. Filas afectadas: ${resultado.rowCount}`);

        return resultado.rowCount;

    } catch (error) {
        console.error("Error en eliminar usuario en la base de datos:", error);
        throw error;
    }
};

export const buscarUsuario = async (correoUsuario) => {
    try {
        const { email } = correoUsuario;

        const query = `
        SELECT 
        nombre, 
        email, 
        telefono, 
        rol
        FROM usuario
        WHERE email = $1`;

        const values = [email];

        const resultado = await pool.query(query, values);

        console.log(`Usuario encontrado con éxito. Filas encontradas: ${resultado.rowCount}`);

        return resultado.rows;

    } catch (error) {
        console.error("Error en buscar usuario en la base de datos:", error);
        throw error;
    }
};
