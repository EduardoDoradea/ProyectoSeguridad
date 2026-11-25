import { Router } from "express";
import { verificarToken, autorizarRoles } from '../middleware/jwt.js';
import { upload, validarContenidoImagen } from '../middleware/multer.js';
import * as controladorProducto from "../controladores/productoControlador.js";

const router = Router();

const validarIdProductoParam = (req, res, next) => {
    if (!/^[1-9]\d*$/.test(String(req.params.idProducto || ""))) {
        return res.status(400).json({ error: "ID de producto inválido." });
    }
    next();
};

// Rutas públicas para Producto
router.get('/productos', controladorProducto.getProductos);
router.post('/buscarProducto', controladorProducto.getProductoByNombre);

// Rutas protegidas por rol (la autorización ocurre ANTES de procesar archivos en Multer)
router.post('/buscarProductoAdmin', verificarToken, autorizarRoles('admin'), controladorProducto.getProductoByNombreAdmin);
router.get('/productosVendedor', verificarToken, autorizarRoles('vendedor'), controladorProducto.getProductosVendedor);
router.get('/productosAdmin', verificarToken, autorizarRoles('admin'), controladorProducto.getProductosAdmin);

router.post(
    '/insertarProducto',
    verificarToken,
    autorizarRoles('vendedor', 'admin'),
    upload.single('imagenProducto'),
    validarContenidoImagen,
    controladorProducto.postProducto
);

router.put(
    '/actualizarProducto/:idProducto',
    verificarToken,
    autorizarRoles('admin'),
    validarIdProductoParam,
    upload.single('imagenProducto'),
    validarContenidoImagen,
    controladorProducto.putProducto
);

router.put(
    '/actualizarProductoActivo/:idProducto',
    verificarToken,
    autorizarRoles('admin'),
    validarIdProductoParam,
    controladorProducto.putProductoActivo
);

export default router;
