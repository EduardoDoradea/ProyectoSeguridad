import { pool } from "../configSQL.js";

// MOSTRAR TODOS LOS PRODUCTOS PARA QUE SE VEAN EN LA WEB PUBLICO 
export const mostrarProductos = async () => {
    try {
        const query = `SELECT 
        p."idProducto",
        p.nombre, 
        p.descripcion,
        p.stock, 
        p.precio, 
        p.imagen, 
        p.activo,
        SPLIT_PART(u.email, '@', 1) AS carnet_vendedor
        FROM producto AS p
        INNER JOIN usuario AS u 
        ON u."idUsuario" = p."idVendedor"
        WHERE p.activo = true`;

        const resultado = await pool.query(query);

        console.log(`Productos de la base de datos ${resultado.rowCount}`);

        return resultado.rows;

    } catch (error) {
        console.error("Error en mostrar productos en la base de datos:", error);
        throw error;
    }
};

// MOSTRAR TODOS LOS PRODUCTOS PARA QUE SE VEAN EN LA WEB SOLO LA VISTA DE ADMIN
export const mostrarProductosAdmin = async () => {
    try {
        const query = `SELECT 
        p."idProducto",
        p.nombre, 
        p.descripcion,
        p.stock, 
        p.precio, 
        p.imagen, 
        p.activo,
        SPLIT_PART(u.email, '@', 1) AS carnet_vendedor
        FROM producto AS p
        INNER JOIN usuario AS u 
        ON u."idUsuario" = p."idVendedor"`;

        const resultado = await pool.query(query);

        console.log(`Productos de la base de datos ${resultado.rowCount}`);

        return resultado.rows;

    } catch (error) {
        console.error("Error en mostrar productos en la base de datos:", error);
        throw error;
    }
};


// ESTA FUNCION SOLO PUEDE UTILIZARLA EL VENDEDOR Y ADMINISTRADOR PARA PODER INSERTAR UN PRODUCTO
export const insertarProducto = async (datosProducto) => {
    try {
        const { nombre, descripcion, stock, precio, imagen, idVendedor } = datosProducto;

        const query = `
            INSERT INTO producto (nombre, descripcion, stock, precio, imagen, "idVendedor") 
            VALUES ($1, $2, $3, $4, $5, $6) 
            RETURNING *;
        `;

        const values = [nombre, descripcion, stock, precio, imagen, idVendedor];

        const resultado = await pool.query(query, values);

        console.log(`Producto insertado con éxito. Filas afectadas: ${resultado.rowCount}`);

        return resultado.rows[0];

    } catch (error) {
        console.error("Error crítico en insertar un producto:", error.message);
        throw error;
    }
};

// FUNCION DONDE ACTUALIZAMOS EL PRODUCTO EXCEPTO SU ATRIBUTO ACTIVO
export const actualizarProducto = async (datosProductoActualizar) => {
    try {
        const { idProducto, nombre, descripcion, stock, precio, imagen, idVendedor } = datosProductoActualizar;

        const query = `
            UPDATE producto
            SET 
                nombre = COALESCE($1, nombre),
                descripcion = COALESCE($2, descripcion),
                stock = COALESCE($3, stock),
                precio = COALESCE($4, precio),
                imagen = COALESCE($5, imagen)
            WHERE "idProducto" = $6
            RETURNING *;
        `;

        const values = [
            nombre || null,
            descripcion || null,
            stock ?? null,
            precio ?? null,
            imagen || null,
            idProducto,
        ];

        const resultado = await pool.query(query, values);

        console.log(`Producto actualizado con éxito. Filas afectadas: ${resultado.rowCount}`);

        return resultado.rows[0];

    } catch (error) {
        console.error("Error crítico en actualizarProducto:", error.message);
        throw error;
    }
};

// FUNCION PARA ACTUALIZAR EL CAMPO ACTIVO A FALSE O TRUE PARA MOSTRAR SI EXISTE PRODUCTO O NO
export const actualizarProductoActivo = async ({ idProducto, activo }) => {
    try {
        const query = `
            UPDATE producto
            SET 
                activo = $1 
            WHERE "idProducto" = $2
            RETURNING *;
        `;

        const values = [
            activo,
            idProducto
        ];

        const resultado = await pool.query(query, values);

        console.log(`Producto actualizado con éxito. Filas afectadas: ${resultado.rowCount}`);

        return resultado.rows[0];

    } catch (error) {
        console.error("Error crítico en actualizarProductoActivo:", error.message);
        throw error;
    }
};

// FUNCION PARA EXTRAER LOS PRODUCTOS DE UN VENDEDOR EN ESPECIFICO
export const mostrarProductosVendedor = async (idVendedor) => {
    try {
        const query = `
            SELECT 
                p."idProducto",
                p.nombre, 
                p.descripcion,
                p.stock, 
                p.precio, 
                p.imagen, 
                p.activo,
                p."idVendedor"
            FROM producto AS p
            WHERE p."idVendedor" = $1 AND p.activo = true
        `;

        const values = [idVendedor];

        const resultado = await pool.query(query, values);

        return resultado.rows;

    } catch (error) {
        console.error("Error al obtener los productos del vendedor en la base de datos:", error);
        throw error;
    }
}

//FUNCION PARA BUSCAR PRODUCTO POR NOMBRE LOS QUE ESTAN ACTIVOS 
export const buscarProducto = async ({ nombreProducto }) => {
    try {
        const query = `
        SELECT 
            "idProducto", 
            nombre, 
            descripcion, 
            stock,
            precio,
            imagen,
            activo
        FROM producto 
        WHERE nombre ILIKE $1 AND activo = true 
        `;

        const valorBusqueda = `%${nombreProducto}%`;
        const values = [valorBusqueda];

        const resultado = await pool.query(query, values);

        console.log(`Producto(s) encontrado(s) con éxito. Filas encontradas: ${resultado.rowCount}`);

        return resultado.rows;

    } catch (error) {
        console.error("Error en buscar producto en la base de datos:", error);
        throw error;
    }
};

// FUNCION PARA BUSCAR PRODUCTO POR NOMBRE TODOS ADMIN
//FUNCION PARA BUSCAR PRODUCTO POR NOMBRE 
export const buscarProductoAdmin = async ({ nombreProducto }) => {
    try {
        const query = `
        SELECT 
            "idProducto", 
            nombre, 
            descripcion, 
            stock,
            precio,
            imagen,
            activo
        FROM producto 
        WHERE nombre ILIKE $1 
        `;

        const valorBusqueda = `%${nombreProducto}%`;
        const values = [valorBusqueda];

        const resultado = await pool.query(query, values);

        console.log(`Producto(s) encontrado(s) con éxito. Filas encontradas: ${resultado.rowCount}`);

        return resultado.rows;

    } catch (error) {
        console.error("Error en buscar producto en la base de datos:", error);
        throw error;
    }
};
