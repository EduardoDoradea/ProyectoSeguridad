import { Router } from "express";
import * as facturaControlador from "../controladores/facturaControlador.js";
import { autenticarToken } from "../middleware/jwt.js"; // Verifica que se llame así tu middleware

const router = Router();

router.get("/metodos-pago", facturaControlador.getMetodosPago);
router.post("/crear", autenticarToken, facturaControlador.postFactura);
router.get("/:idFactura", autenticarToken, facturaControlador.getFacturaById);

export default router;