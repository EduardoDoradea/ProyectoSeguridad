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
        console.error("Error en mostrar métodos de pago en la base de datos:", error.message);
        throw error;
    }
};

// Genera la factura recalculando precios y total desde la BD bajo bloqueo transaccional (FOR UPDATE)
export const insertarFactura = async ({ FK_idUsuario, FK_idMetodoPago, productos }) => {
    const client = await pool.connect();
    try {
        await client.query('BEGIN');

        // 1. Verificar que el método de pago exista
        const resMetodo = await client.query(
            'SELECT "idMetodoPago" FROM public.metodopago WHERE "idMetodoPago" = $1;',
            [FK_idMetodoPago]
        );
        if (resMetodo.rowCount === 0) {
            const err = new Error("Método de pago inválido.");
            err.status = 400;
            throw err;
        }

        // 2. Ordenar por ID de producto para evitar interbloqueos (deadlocks) al adquirir bloqueos FOR UPDATE
        const itemsOrdenados = [...productos].sort((a, b) => a.FK_idProducto - b.FK_idProducto);
        const detallesCalculados = [];
        let totalCentavos = 0;

        for (const item of itemsOrdenados) {
            const resProd = await client.query(
                'SELECT "idProducto", nombre, precio, stock, activo FROM "producto" WHERE "idProducto" = $1 FOR UPDATE;',
                [item.FK_idProducto]
            );

            const prod = resProd.rows[0];
            if (!prod || prod.activo !== true) {
                const err = new Error("Uno o más productos seleccionados ya no están disponibles.");
                err.status = 400;
                throw err;
            }

            if (Number(prod.stock) < item.cantidadProducto) {
                const err = new Error(`Stock insuficiente para "${prod.nombre}". Disponible: ${prod.stock}.`);
                err.status = 400;
                throw err;
            }

            const precioUnitarioReal = Number(prod.precio);
            totalCentavos += Math.round(precioUnitarioReal * 100) * item.cantidadProducto;

            detallesCalculados.push({
                FK_idProducto: item.FK_idProducto,
                cantidadProducto: item.cantidadProducto,
                precioProducto: precioUnitarioReal
            });
        }

        const totalPagarReal = Number((totalCentavos / 100).toFixed(2));

        // 3. Insertar cabecera con el total calculado en el servidor
        const queryFactura = `
            INSERT INTO "factura" ("totalPagar", "fecha", "FK_idUsuario", "FK_idMetodoPago")
            VALUES ($1, NOW(), $2, $3)
            RETURNING "idFactura", "totalPagar", "fecha", "FK_idUsuario", "FK_idMetodoPago";
        `;
        const resFactura = await client.query(queryFactura, [totalPagarReal, FK_idUsuario, FK_idMetodoPago]);
        const nuevaFactura = resFactura.rows[0];
        const idFacturaGenerada = nuevaFactura.idFactura;

        // 4. Insertar detalles con el precio real de la BD y descontar unidades garantizando stock >= 0
        const queryDetalle = `
            INSERT INTO "detallefactura" ("cantidadProducto", "precioProducto", "FK_idProducto", "FK_idFactura")
            VALUES ($1, $2, $3, $4);
        `;

        for (const det of detallesCalculados) {
            await client.query(queryDetalle, [
                det.cantidadProducto,
                det.precioProducto,
                det.FK_idProducto,
                idFacturaGenerada
            ]);

            await client.query(
                'UPDATE "producto" SET stock = stock - $1 WHERE "idProducto" = $2 AND stock >= $1;',
                [det.cantidadProducto, det.FK_idProducto]
            );
        }

        await client.query('COMMIT');
        return nuevaFactura;
    } catch (error) {
        await client.query('ROLLBACK');
        if (!error.status) {
            console.error("Error en insertar factura en la base de datos:", error.message);
        }
        throw error;
    } finally {
        client.release();
    }
};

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
        console.error("Error en mostrar factura por id en la base de datos:", error.message);
        throw error;
    }
};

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
        console.error("Error al mostrar compras del usuario:", error.message);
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

        const facturasCompletas = facturas.map(factura => ({
            ...factura,
            detalles: todosLosDetalles.filter(detalle => detalle.FK_idFactura === factura.idFactura)
        }));

        return facturasCompletas;

    } catch (error) {
        console.error("Error al mostrar todas las facturas:", error.message);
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

        const resDetalles = await pool.query(queryDetalles, [idFactura, emitida]);
        return resDetalles.rows;
    } catch (error) {
        console.error("Error al actualizar el estado de factura:", error.message);
        throw error;
    }
};
