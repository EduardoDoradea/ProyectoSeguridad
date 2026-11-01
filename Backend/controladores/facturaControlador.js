import * as facturaDao from "../baseDatos/DAOs/facturaDao.js";

// Esta puesto el endpoint para obtener los metodos de pago disponibles 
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

// Este endpoint permite registrar una factura y sus detalles, además de descontar el stock de los productos comprados
export const postFactura = async (req, res) => {
    try {
        console.log("--- DEBUG REGISTRAR FACTURA ---");
        const { FK_idUsuario, FK_idMetodoPago, totalPagar, productos } = req.body;

        if (!FK_idUsuario || !FK_idMetodoPago || !totalPagar || !productos || productos.length === 0) {
            return res.status(400).json({ error: "Datos de factura o productos incompletos." });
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

// El endpoint que nos permite obtener una factura competa por su ID, incluyendo detalles y método de pago.
/* De igual manera introducimos la vulnerabilidad de IDOR 
 en la cual cualquier usuario puede consultar la factura de otro usuario si conoce el ID de la factura. */
export const getFacturaById = async (req, res) => {
    try {
        console.log("--- DEBUG MOSTRAR FACTURA POR ID ---");
        const { idFactura } = req.params;

        const resultado = await facturaDao.mostrarFacturaPorId({ idFactura });

        if (!resultado) {
            return res.status(404).json({ error: "Factura no encontrada." });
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