import { Router } from "express";
import * as facturaControlador from "../controladores/facturaControlador.js";
import { verificarToken } from "../middleware/jwt.js";

const router = Router();

// Endpoint público para ver los métodos de pago disponibles
router.get("/metodos-pago", facturaControlador.getMetodosPago);

// Endpoints protegidos con token
router.post("/crear", verificarToken, facturaControlador.postFactura);
router.put("/actualizarEstadoFactura/:idFactura", verificarToken, facturaControlador.putEstadoFactura);
router.get("/mostrarFacturas", verificarToken, facturaControlador.getFacturas);
router.get("/:idFactura", verificarToken, facturaControlador.getFacturaById);

export default router;