import { pool } from "../configSQL.js";

// 
export const mostrarProductos = async () => {
    try {
        const query = `SELECT 
        "idProducto",
        nombre, 
        descripcion,
        stock, 
        precio, 
        imagen 
        FROM producto`;

        const resultado = await pool.query(query);

        console.log(`Productos de la base de datos ${resultado.rowCount}`);

        return resultado.rows;

    } catch (error) {
        console.error("Error en mostrar productos en la base de datos:", error);
        throw error;
    }
};


export const insertarProducto = async (datosProducto) => {
    try {
        const { nombre, descripcion, stock, precio, imagen } = datosProducto;

        const query = `
            INSERT INTO producto (nombre, descripcion, stock, precio, imagen) 
            VALUES ($1, $2, $3, $4, $5) 
            RETURNING *;
        `;

        const values = [nombre, descripcion, stock, precio, imagen];

        const resultado = await pool.query(query, values);

        console.log(`Producto insertado con éxito. Filas afectadas: ${resultado.rowCount}`);

        return resultado.rows[0];

    } catch (error) {
        console.error("Error crítico en insertar un producto:", error.message);
        throw error;
    }
};


export const eliminarProducto = async (idProductoEliminar) => {
    try {
        const { idProducto } = idProductoEliminar;

        const query = `
        DELETE FROM producto
        WHERE "idProducto" = $1`;

        const values = [idProducto];

        const resultado = await pool.query(query, values);

        console.log(`Producto eliminado con éxito. Filas afectadas: ${resultado.rowCount}`);

        return resultado.rowCount;

    } catch (error) {
        console.error("Error en eliminar producto en la base de datos:", error);
        throw error;
    }
}