import { Router } from "express";
import * as facturaControlador from "../controladores/facturaControlador.js";

const router = Router();

// Definimos los enndpoints para la gestión de facturas y métodos de pago
router.get("/metodos-pago", facturaControlador.getMetodosPago);
router.post("/crear", facturaControlador.postFactura);
router.get("/:idFactura", facturaControlador.getFacturaById);

export default router;