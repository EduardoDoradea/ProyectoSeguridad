import { pool } from "../configSQL.js";

export const mostrarMetodosPago = async () => {
    try {
        const query = `
            SELECT "idMetodoPago", "tipo"
            FROM public.metodopago
            ORDER BY "idMetodoPago" ASC;
        `;

        const resultado = await pool.query(query);
        return resultado.rows;
    } catch (error) {
        console.error("Error en mostrar métodos de pago en la base de datos:", error);
        throw error;
    }
};

// Generacion de la factura con sus detalles y descuenta las unidades del inventario 
export const insertarFactura = async ({ FK_idUsuario, FK_idMetodoPago, totalPagar, productos }) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN'); // Inicia la transacción

        // Inserta la cabecera de la factura
        const queryFactura = `
            INSERT INTO "factura" ("totalPagar", "fecha", "FK_idUsuario", "FK_idMetodoPago")
            VALUES ($1, NOW(), $2, $3)
            RETURNING "idFactura", "totalPagar", "fecha", "FK_idUsuario", "FK_idMetodoPago";
        `;
        const resFactura = await client.query(queryFactura, [totalPagar, FK_idUsuario, FK_idMetodoPago]);
        const nuevaFactura = resFactura.rows[0];
        const idFacturaGenerada = nuevaFactura.idFactura;

        // Inserta cada ítem comprado en la tabla detalleFactura
        const queryDetalle = `
            INSERT INTO "detallefactura" ("cantidadProducto", "precioProducto", "FK_idProducto", "FK_idFactura")
            VALUES ($1, $2, $3, $4);
        `;

        for (const item of productos) {
            await client.query(queryDetalle, [
                item.cantidadProducto,
                item.precioProducto,
                item.FK_idProducto,
                idFacturaGenerada
            ]);

            // Descuenta las unidades del inventario
            await client.query(
                'UPDATE "producto" SET stock = stock - $1 WHERE "idProducto" = $2;',
                [item.cantidadProducto, item.FK_idProducto]
            );
        }

        await client.query('COMMIT'); // Guarda todos los cambios en la BD
        return nuevaFactura;
    } catch (error) {
        await client.query('ROLLBACK'); // Deshace todos los cambios si ocurre un error 
        console.error("Error en insertar factura en la base de datos:", error);
        throw error;
    } finally {
        client.release(); // Libera el cliente de la conexion 
    }
};

// 3. Consulta para ver la factura completa 
export const mostrarFacturaPorId = async ({ idFactura }) => {
    try {
        const queryCabecera = `
            SELECT 
                f."idFactura",
                f."totalPagar",
                f."emitida",
                f."fecha",
                f."FK_idUsuario",
                u."nombre" AS "nombreCliente",
                u."email" AS "emailCliente",
                m."tipo" AS "metodoPago"
            FROM "factura" f
            JOIN "usuario" u ON f."FK_idUsuario" = u."idUsuario"
            JOIN "metodopago" m ON f."FK_idMetodoPago" = m."idMetodoPago"
            WHERE f."idFactura" = $1;
        `;
        const resCabecera = await pool.query(queryCabecera, [idFactura]);

        if (resCabecera.rows.length === 0) return null;

        const queryDetalles = `
            SELECT 
                d."idDetalleFactura",
                d."cantidadProducto",
                d."precioProducto",
                p."nombre" AS "nombreProducto"
            FROM "detallefactura" d
            JOIN "producto" p ON d."FK_idProducto" = p."idProducto"
            WHERE d."FK_idFactura" = $1;
        `;
        const resDetalles = await pool.query(queryDetalles, [idFactura]);

        return {
            factura: resCabecera.rows[0],
            detalles: resDetalles.rows
        };
    } catch (error) {
        console.error("Error en mostrar factura por id en la base de datos:", error);
        throw error;
    }

};

// Obtener todas las compras de un usuario
export const mostrarComprasPorUsuario = async (idUsuario) => {
    try {
        const query = `
            SELECT
                f."idFactura",
                f."fecha",
                f."totalPagar",
                m."tipo" AS "metodoPago"
            FROM "factura" f
            INNER JOIN metodopago m
                ON f."FK_idMetodoPago" = m."idMetodoPago"
            WHERE f."FK_idUsuario" = $1 AND f."emitida" = true 
            ORDER BY f."fecha" DESC;
        `;

        const resultado = await pool.query(query, [idUsuario]);

        return resultado.rows;

    } catch (error) {
        console.error("Error al mostrar compras del usuario:", error);
        throw error;
    }
};

export const mostrarFacturas = async () => {
    try {
        const queryCabecera = `
            SELECT 
                f."idFactura",
                f."totalPagar",
                f."fecha",
                f."emitida",
                u."nombre" AS "nombreCliente",
                u."email" AS "emailCliente",
                m."tipo" AS "metodoPago"
            FROM "factura" f
            JOIN "usuario" u ON f."FK_idUsuario" = u."idUsuario"
            JOIN "metodopago" m ON f."FK_idMetodoPago" = m."idMetodoPago"
        `;
        const resCabecera = await pool.query(queryCabecera);
        const facturas = resCabecera.rows;

        if (facturas.length === 0) return [];

        const queryDetalles = `
            SELECT 
                d."idDetalleFactura",
                d."cantidadProducto",
                d."precioProducto",
                d."FK_idFactura",
                p."nombre" AS "nombreProducto"
            FROM "detallefactura" d
            JOIN "producto" p ON d."FK_idProducto" = p."idProducto";
        `;
        const resDetalles = await pool.query(queryDetalles);
        const todosLosDetalles = resDetalles.rows;

        const facturasCompletas = facturas.map(factura => {
            return {
                ...factura,
                detalles: todosLosDetalles.filter(detalle => detalle.FK_idFactura === factura.idFactura)
            };
        });

        return facturasCompletas;

    } catch (error) {
        console.error("Error al mostrar todas las facturas:", error);
        throw error;
    }
};

export const cambiarEstadoFactura = async (idFactura, emitida) => {
    try {
        const queryDetalles = `
            UPDATE "factura"
            SET "emitida" = $2
            WHERE "idFactura" = $1
            RETURNING *;
        `;

        const values = [idFactura, emitida];
        const resDetalles = await pool.query(queryDetalles, values);

        return resDetalles.rows;
    } catch (error) {
        console.error("Error al actualizar el estado de factura:", error);
        throw error;
    }
};
