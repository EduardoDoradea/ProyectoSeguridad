import { Router } from "express";
import * as facturaControlador from "../controladores/facturaControlador.js";
import { verificarToken } from "../middleware/jwt.js";

const router = Router();

// Métodos de pago
router.get("/metodos-pago", facturaControlador.getMetodosPago);

// Registrar factura
router.post("/crear", verificarToken, facturaControlador.postFactura);

// Historial de compras
router.get("/mis-compras", verificarToken, facturaControlador.getMisCompras);
router.get("/mostrarFacturas", verificarToken, facturaControlador.getFacturas);

router.get("/:idFactura", verificarToken, facturaControlador.getFacturaById);
// Consultar factura por ID (debe quedar al final)
router.put("/actualizarEstadoFactura/:idFactura", verificarToken, facturaControlador.putEstadoFactura);

export default router;