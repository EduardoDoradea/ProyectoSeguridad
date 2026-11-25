import * as facturaDao from "../baseDatos/DAOs/facturaDao.js";

const REGEX_ID_POSITIVO = /^[1-9]\d*$/;

export const getMetodosPago = async (req, res) => {
    try {
        const metodosPago = await facturaDao.mostrarMetodosPago();
        res.status(200).json({ mensaje: "Métodos de pago obtenidos exitosamente.", metodosPago });
    } catch (error) {
        console.error("Error en encontrar métodos de pago:", error.message);
        res.status(500).json({ error: "No se pudieron obtener los métodos de pago." });
    }
};

// Registra una factura validando rol comprador, stock real y recalculando precios/total en el servidor
export const postFactura = async (req, res) => {
    try {
        const FK_idUsuario = req.user?.idusuario || req.user?.idUsuario;
        const rolUsuario = String(req.user?.rol || "").toLowerCase();

        if (!FK_idUsuario) {
            return res.status(401).json({ error: "Usuario no autenticado o token inválido." });
        }

        if (rolUsuario !== "comprador" && rolUsuario !== "cliente") {
            return res.status(403).json({ error: "Solo los usuarios con rol comprador pueden generar facturas." });
        }

        const { FK_idMetodoPago, productos } = req.body || {};
        const metodoPagoNum = Number(FK_idMetodoPago);

        if (
            !Number.isInteger(metodoPagoNum) ||
            metodoPagoNum <= 0 ||
            !Array.isArray(productos) ||
            productos.length === 0 ||
            productos.length > 100
        ) {
            return res.status(400).json({ error: "Datos de factura o productos inválidos." });
        }

        // Validar que cada ítem tenga ID y cantidad enteros estrictamente positivos y consolidar duplicados
        const mapaCantidades = new Map();
        for (const item of productos) {
            const idProd = Number(item?.FK_idProducto);
            const cant = Number(item?.cantidadProducto);

            if (!Number.isInteger(idProd) || idProd <= 0 || !Number.isInteger(cant) || cant <= 0) {
                return res.status(400).json({ error: "Cantidades o identificadores de producto inválidos." });
            }

            mapaCantidades.set(idProd, (mapaCantidades.get(idProd) || 0) + cant);
        }

        const productosValidados = Array.from(mapaCantidades.entries()).map(([FK_idProducto, cantidadProducto]) => ({
            FK_idProducto,
            cantidadProducto
        }));

        const facturaInsertada = await facturaDao.insertarFactura({
            FK_idUsuario,
            FK_idMetodoPago: metodoPagoNum,
            productos: productosValidados
        });

        res.status(201).json({
            mensaje: "Factura y detalles registrados exitosamente.",
            facturaInsertada
        });
    } catch (error) {
        if (error.status === 400) {
            return res.status(400).json({ error: error.message });
        }
        console.error("Error en registrar factura:", error.message);
        res.status(500).json({ error: "No se pudo procesar la compra." });
    }
};

// Control de Acceso: Solo el administrador o el dueño legítimo pueden consultar la factura
export const getFacturaById = async (req, res) => {
    try {
        const { idFactura } = req.params;
        if (!REGEX_ID_POSITIVO.test(String(idFactura || ""))) {
            return res.status(400).json({ error: "ID de factura inválido." });
        }

        const resultado = await facturaDao.mostrarFacturaPorId({ idFactura });

        if (!resultado) {
            return res.status(404).json({ error: "Factura no encontrada." });
        }

        const idUsuarioSesion = req.user?.idusuario || req.user?.idUsuario;
        const rolUsuarioSesion = String(req.user?.rol || "").toLowerCase();
        const idDuenioFactura = resultado.factura?.FK_idUsuario || resultado.factura?.fk_idusuario;

        const esDuenio =
            idUsuarioSesion &&
            idDuenioFactura &&
            String(idDuenioFactura) === String(idUsuarioSesion);

        // Respuesta 404 uniforme para no administradores si la factura es ajena (evita enumeración de IDs)
        if (rolUsuarioSesion !== "admin" && !esDuenio) {
            return res.status(404).json({ error: "Factura no encontrada." });
        }

        res.status(200).json({
            mensaje: "Factura obtenida exitosamente.",
            resultado
        });
    } catch (error) {
        console.error("Error en consultar factura:", error.message);
        res.status(500).json({ error: "No se pudo consultar la factura." });
    }
};

export const getMisCompras = async (req, res) => {
    try {
        const idUsuario = req.user?.idusuario || req.user?.idUsuario;

        if (!idUsuario) {
            return res.status(401).json({
                error: "No se pudo identificar al usuario."
            });
        }

        const compras = await facturaDao.mostrarComprasPorUsuario(idUsuario);

        res.status(200).json({
            mensaje: "Historial de compras obtenido exitosamente.",
            compras
        });

    } catch (error) {
        console.error("Error en mostrar mis compras:", error.message);
        res.status(500).json({
            error: "No se pudo obtener el historial de compras."
        });
    }
};

export const getFacturas = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para observar las facturas." });
        }

        const facturas = await facturaDao.mostrarFacturas();

        res.status(200).json({
            mensaje: "Facturas obtenidas con éxito.",
            facturas
        });

    } catch (error) {
        console.error("Error en obtener facturas:", error.message);
        res.status(500).json({ error: "No se pudieron cargar las facturas." });
    }
};

export const putEstadoFactura = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            return res.status(403).json({ error: "No tienes permisos para anular facturas." });
        }

        const { idFactura } = req.params;
        if (!REGEX_ID_POSITIVO.test(String(idFactura || ""))) {
            return res.status(400).json({ error: "ID de factura inválido." });
        }

        const { emitida } = req.body || {};

        if (typeof emitida !== "boolean") {
            return res.status(400).json({ error: "Debes enviar un estado 'emitida' válido (true o false)." });
        }

        const facturaActualizada = await facturaDao.cambiarEstadoFactura(idFactura, emitida);

        if (facturaActualizada.length === 0) {
            return res.status(404).json({ error: "Factura no encontrada." });
        }

        res.status(200).json({
            mensaje: `La factura ${idFactura} ahora está ${emitida ? 'emitida' : 'anulada'}.`,
            detalles: facturaActualizada
        });

    } catch (error) {
        console.error("Error al cambiar el estado de la factura:", error.message);
        res.status(500).json({ error: "Error interno del servidor." });
    }
};
