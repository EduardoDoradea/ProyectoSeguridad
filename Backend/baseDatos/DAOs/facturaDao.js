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
export const insertarFactura = async ({ FK_idUsuario, FK_idMetodoPago, productos }) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');
        let totalCalculado = 0;
        const detallesValidados = [];

        // 1. Validar stock, bloquear fila y calcular precios reales desde la BD
        for (const item of productos) {
            const idProd = item.FK_idProducto || item.idProducto;
            const cantidad = Number(item.cantidadProducto);

            if (!Number.isInteger(cantidad) || cantidad <= 0) {
                throw new Error("La cantidad debe ser un número entero mayor a 0.");
            }

            const { rows } = await client.query(
                `SELECT precio, stock FROM "producto" WHERE "idProducto" = $1 AND activo = true FOR UPDATE`,
                [idProd]
            );

            if (rows.length === 0) throw new Error("Producto no disponible.");
            if (rows[0].stock < cantidad) throw new Error("Stock insuficiente.");

            const precioReal = Number(rows[0].precio);
            totalCalculado += precioReal * cantidad;

            detallesValidados.push({
                FK_idProducto: idProd,
                cantidadProducto: cantidad,
                precioReal
            });
        }

        // 2. Insertar la cabecera usando totalCalculado (NUNCA el del frontend)
        const queryFactura = `
            INSERT INTO "factura" ("totalPagar", "fecha", "FK_idUsuario", "FK_idMetodoPago")
            VALUES ($1, NOW(), $2, $3)
            RETURNING "idFactura", "totalPagar", "fecha", "FK_idUsuario", "FK_idMetodoPago";
        `;
        const resFactura = await client.query(queryFactura, [totalCalculado, FK_idUsuario, FK_idMetodoPago]);
        const nuevaFactura = resFactura.rows[0];
        const idFacturaGenerada = nuevaFactura.idFactura;

        // 3. Insertar detalles con precioReal y descontar stock una sola vez
        const queryDetalle = `
            INSERT INTO "detallefactura" ("cantidadProducto", "precioProducto", "FK_idProducto", "FK_idFactura")
            VALUES ($1, $2, $3, $4);
        `;

        for (const item of detallesValidados) {
            await client.query(queryDetalle, [
                item.cantidadProducto,
                item.precioReal,
                item.FK_idProducto,
                idFacturaGenerada
            ]);

            await client.query(
                `UPDATE "producto" SET stock = stock - $1 WHERE "idProducto" = $2;`,
                [item.cantidadProducto, item.FK_idProducto]
            );
        }

        await client.query('COMMIT');
        return nuevaFactura;
    } catch (error) {
        await client.query('ROLLBACK');
        console.error("Error en insertar factura en la base de datos:", error);
        throw error;
    } finally {
        client.release();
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
