import { Router } from "express";
import { verificarToken } from '../middleware/jwt.js';
import  { upload }  from '../middleware/multer.js';
import * as controladorProducto from "../controladores/productoControlador.js";

const router = Router();

// Rutas para Producto
router.get('/productos', controladorProducto.getProductos);
// Debe ser POST para poder recibir el req.body
router.post('/buscarProducto', controladorProducto.getProductoByNombre);
router.post('/buscarProductoAdmin', verificarToken, controladorProducto.getProductoByNombreAdmin);

// Rutas del Vendedor
router.get('/productosVendedor', verificarToken, controladorProducto.getProductosVendedor); 

// Rutas para el administrador metodos CRUD de productos
router.get('/productosAdmin', verificarToken, controladorProducto.getProductosAdmin);
router.post('/insertarProducto', verificarToken, upload.single('imagenProducto'), controladorProducto.postProducto);
router.put('/actualizarProducto/:idProducto', verificarToken, upload.single('imagenProducto'), controladorProducto.putProducto);
router.put('/actualizarProductoActivo/:idProducto', verificarToken, controladorProducto.putProductoActivo);

export default router;