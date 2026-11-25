import * as facturaDao from "../baseDatos/DAOs/facturaDao.js";

// Endpoint para obtener los métodos de pago disponibles 
export const getMetodosPago = async (req, res) => {
    try {
        console.log("--- DEBUG MOSTRAR METODOS DE PAGO ---");
        const metodosPago = await facturaDao.mostrarMetodosPago();
        res.status(200).json({ mensaje: "Métodos de pago obtenidos exitosamente.", metodosPago });
    } catch (error) {
        console.error("Error en encontrar métodos de pago:", error);
        res.status(500).json({ error: "No se pudieron obtener los métodos de pago." });
    }
};

// Endpoint que permite registrar una factura y sus detalles, descontando stock
// Eliminamos la verificación de rol, ya que cualquier usuario autenticado puede registrar una factura
export const postFactura = async (req, res) => {
    try {
        console.log("--- DEBUG REGISTRAR FACTURA ---");
        const { FK_idMetodoPago, totalPagar, productos } = req.body;

        // Se extrae el ID del usuario directamente del token autenticado por el middleware
        const FK_idUsuario = req.user?.idusuario || req.user?.idUsuario;

        if (!FK_idUsuario) {
            return res.status(401).json({ error: "Usuario no autenticado o token inválido." });
        }

        if (!FK_idMetodoPago || !totalPagar || !productos || productos.length === 0) {
            return res.status(400).json({ error: "Datos de factura o productos incompletos." });
        }

        if (!Array.isArray(productos) || productos.length === 0) {
            return res.status(400).json({ error: "La factura debe incluir al menos un producto." });
        }
        for (const item of productos) {
            const cant = Number(item.cantidadProducto);
            if (!Number.isInteger(cant) || cant <= 0) {
                return res.status(400).json({ error: "La cantidad de cada producto debe ser un entero mayor a 0." });
            }
        }

        const facturaInsertada = await facturaDao.insertarFactura({
            FK_idUsuario,
            FK_idMetodoPago,
            totalPagar,
            productos
        });

        res.status(201).json({
            mensaje: "Factura y detalles registrados exitosamente.",
            facturaInsertada
        });
    } catch (error) {
        console.error("Error en registrar factura:", error);
        res.status(500).json({ error: "No se pudo procesar la compra." });
    }
};

// Endpoint que permite consultar una factura por su ID
// Control de Acceso: Solo el administrador o el dueño de la factura tienen autorización
export const getFacturaById = async (req, res) => {
    console.log("ENTRÓ A GET FACTURA BY ID");

    try {
        console.log("--- DEBUG MOSTRAR FACTURA POR ID ---");
        const { idFactura } = req.params;

        const resultado = await facturaDao.mostrarFacturaPorId({ idFactura });

        if (!resultado) {
            return res.status(404).json({ error: "Factura no encontrada." });
        }

        const idUsuarioSesion = req.user?.idusuario || req.user?.idUsuario;
        const rolUsuarioSesion = req.user?.rol;

        // Se busca el ID del dueño dentro del objeto factura retornado por el DAO
        const idDuenioFactura = resultado.factura?.FK_idUsuario || resultado.factura?.fk_idusuario;

        // Se valida si quien consulta es el dueño legítimo
        const esDuenio =
            idUsuarioSesion &&
            idDuenioFactura &&
            String(idDuenioFactura) === String(idUsuarioSesion);
        // Si no es admin y tampoco es el dueño de la factura, se bloquea el acceso con 403
        if (rolUsuarioSesion !== "admin" && !esDuenio) {
            return res.status(403).json({
                error: "Acceso denegado: no cuentas con los permisos suficientes para ver esta factura."
            });
        }

        res.status(200).json({
            mensaje: "Factura obtenida exitosamente.",
            resultado
        });
    } catch (error) {
        console.error("Error en consultar factura:", error);
        res.status(500).json({ error: "No se pudo consultar la factura." });
    }
};

// Obtener el historial de compras del usuario autenticado
export const getMisCompras = async (req, res) => {
    console.log("ENTRÓ A GET MIS COMPRAS");
    try {
        console.log("--- DEBUG MOSTRAR MIS COMPRAS ---");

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
        console.error("Error en mostrar mis compras:", error);

        res.status(500).json({
            error: "No se pudo obtener el historial de compras."
        });
    }
};

export const getFacturas = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para observar las facturas." });
        }

        const facturas = await facturaDao.mostrarFacturas();

        res.status(200).json({
            mensaje: "Facturas obtenidas con éxito.",
            facturas
        });

    } catch (error) {
        console.error("Error en obtener facturas:", error);
        res.status(500).json({ error: "No se pudieron cargar las facturas." });
    }
};

export const putEstadoFactura = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes permisos para anular facturas." });
        }

        const { idFactura } = req.params;

        const { emitida } = req.body;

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
        console.error("Error al cambiar el estado de la factura:", error);
        res.status(500).json({ error: "Error interno del servidor." });
    }
};