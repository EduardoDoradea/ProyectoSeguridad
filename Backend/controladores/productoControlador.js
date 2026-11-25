import * as productoDao from "../baseDatos/DAOs/productoDao.js";
import { eliminarArchivoSubido } from "../middleware/multer.js";

const agregarUrlImagen = (productos) =>
    productos.map(producto => ({
        ...producto,
        imagen: producto.imagen ? `/uploads/${producto.imagen}` : ""
    }));

const validarEnteroNoNegativo = (valor) => {
    if (valor === undefined || valor === null || String(valor).trim() === "") return null;
    const num = Number(valor);
    return Number.isInteger(num) && num >= 0 ? num : null;
};

const validarPrecioPositivo = (valor) => {
    if (valor === undefined || valor === null || String(valor).trim() === "") return null;
    const num = Number(valor);
    return Number.isFinite(num) && num > 0 ? Number(num.toFixed(2)) : null;
};

export const getProductos = async (req, res) => {
    try {
        const productos = await productoDao.mostrarProductos();
        res.status(200).json({
            mensaje: "Productos encontrados exitosamente.",
            productos: agregarUrlImagen(productos)
        });
    } catch (error) {
        console.error("Error en encontrar productos:", error.message);
        res.status(500).json({ error: "No se pudo encontrar los productos." });
    }
};

export const getProductosAdmin = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para mirar los productos del administrador." });
        }

        const productos = await productoDao.mostrarProductosAdmin();
        res.status(200).json({
            mensaje: "Productos encontrados exitosamente.",
            productos: agregarUrlImagen(productos)
        });
    } catch (error) {
        console.error("Error en encontrar productos:", error.message);
        res.status(500).json({ error: "No se pudo encontrar los productos." });
    }
};

export const getProductosVendedor = async (req, res) => {
    try {
        if (req.user?.rol !== "vendedor") {
            return res.status(403).json({ error: "No tienes acceso para mirar los productos del vendedor." });
        }

        const idVendedor = req.user.idUsuario;
        const productos = await productoDao.mostrarProductosVendedor(idVendedor);

        res.status(200).json({
            mensaje: "Productos encontrados exitosamente.",
            productos: agregarUrlImagen(productos)
        });
    } catch (error) {
        console.error("Error en encontrar productos del vendedor:", error.message);
        res.status(500).json({ error: "No se pudo encontrar los productos." });
    }
};

export const getProductoByNombre = async (req, res) => {
    try {
        const { nombre } = req.body || {};

        // Mitigación H-07: Validar estrictamente que 'nombre' sea un string válido
        if (!nombre || typeof nombre !== "string" || nombre.trim().length === 0 || nombre.length > 100) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const productos = await productoDao.buscarProducto({ nombreProducto: nombre.trim() });

        res.status(200).json({
            mensaje: "Producto encontrado exitosamente.",
            productoNombre: agregarUrlImagen(productos)
        });
    } catch (error) {
        console.error("Error en encontrar productos:", error.message);
        res.status(500).json({ error: "No se pudo encontrar el producto." });
    }
};

export const getProductoByNombreAdmin = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para buscar todos los productos." });
        }

        const { nombre } = req.body || {};

        if (!nombre || typeof nombre !== "string" || nombre.trim().length === 0 || nombre.length > 100) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const productos = await productoDao.buscarProductoAdmin({ nombreProducto: nombre.trim() });

        res.status(200).json({
            mensaje: "Producto encontrado exitosamente.",
            productoNombre: agregarUrlImagen(productos)
        });
    } catch (error) {
        console.error("Error en encontrar productos:", error.message);
        res.status(500).json({ error: "No se pudo encontrar el producto." });
    }
};

export const postProducto = async (req, res) => {
    try {
        if (req.user?.rol !== "vendedor" && req.user?.rol !== "admin") {
            await eliminarArchivoSubido(req.file);
            return res.status(403).json({ error: "No tienes acceso para insertar el producto." });
        }

        if (!req.file) {
            return res.status(400).json({ message: "La imagen es obligatoria y debe ser PNG o JPG." });
        }

        const { nombre, descripcion, stock, precio } = req.body || {};
        const nombreLimpio = typeof nombre === "string" ? nombre.trim() : "";
        const descLimpia = typeof descripcion === "string" ? descripcion.trim() : "";
        const stockNum = validarEnteroNoNegativo(stock);
        const precioNum = validarPrecioPositivo(precio);

        if (
            nombreLimpio.length === 0 ||
            nombreLimpio.length > 255 ||
            descLimpia.length === 0 ||
            descLimpia.length > 500 ||
            stockNum === null ||
            precioNum === null
        ) {
            await eliminarArchivoSubido(req.file);
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const registroProducto = {
            nombre: nombreLimpio,
            descripcion: descLimpia,
            stock: stockNum,
            precio: precioNum,
            imagen: req.file.filename,
            idVendedor: req.user.idUsuario
        };

        const productoInsertado = await productoDao.insertarProducto(registroProducto);

        res.status(201).json({
            mensaje: "Producto registrado exitosamente.",
            productoInsertado
        });

    } catch (error) {
        await eliminarArchivoSubido(req.file);
        console.error("Error en insertar producto:", error.message);
        res.status(500).json({ error: "No se pudo procesar el producto." });
    }
};

export const putProducto = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            await eliminarArchivoSubido(req.file);
            return res.status(403).json({ error: "No tienes acceso para actualizar productos." });
        }

        const { idProducto } = req.params;
        if (!/^[1-9]\d*$/.test(String(idProducto || ""))) {
            await eliminarArchivoSubido(req.file);
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const { nombre, descripcion, stock, precio } = req.body || {};

        let nombreLimpio = null;
        if (nombre !== undefined && nombre !== null && String(nombre).trim() !== "") {
            if (typeof nombre !== "string" || nombre.trim().length > 255) {
                await eliminarArchivoSubido(req.file);
                return res.status(400).json({ error: "Datos inválidos." });
            }
            nombreLimpio = nombre.trim();
        }

        let descLimpia = null;
        if (descripcion !== undefined && descripcion !== null && String(descripcion).trim() !== "") {
            if (typeof descripcion !== "string" || descripcion.trim().length > 500) {
                await eliminarArchivoSubido(req.file);
                return res.status(400).json({ error: "Datos inválidos." });
            }
            descLimpia = descripcion.trim();
        }

        const stockNum = stock !== undefined && String(stock).trim() !== "" ? validarEnteroNoNegativo(stock) : undefined;
        const precioNum = precio !== undefined && String(precio).trim() !== "" ? validarPrecioPositivo(precio) : undefined;

        if (stockNum === null || precioNum === null) {
            await eliminarArchivoSubido(req.file);
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const datosProductoActualizar = {
            idProducto,
            nombre: nombreLimpio,
            descripcion: descLimpia,
            stock: stockNum,
            precio: precioNum,
            imagen: req.file ? req.file.filename : null
        };

        const productoActualizado = await productoDao.actualizarProducto(datosProductoActualizar);

        if (!productoActualizado) {
            await eliminarArchivoSubido(req.file);
            return res.status(404).json({ error: "Producto no encontrado o no tienes permiso para modificarlo." });
        }

        res.status(200).json({
            mensaje: "Producto actualizado exitosamente.",
            producto: productoActualizado
        });

    } catch (error) {
        await eliminarArchivoSubido(req.file);
        console.error("Error en actualizar producto:", error.message);
        res.status(500).json({ error: "No se pudo procesar el producto." });
    }
};

export const putProductoActivo = async (req, res) => {
    try {
        if (req.user?.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para actualizar productos." });
        }

        const { idProducto } = req.params;
        if (!/^[1-9]\d*$/.test(String(idProducto || ""))) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const { activo } = req.body || {};
        if (typeof activo !== "boolean") {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const productoActivoActualizado = await productoDao.actualizarProductoActivo({ idProducto, activo });

        if (!productoActivoActualizado) {
            return res.status(404).json({ error: "Producto no encontrado o no tienes permiso para modificarlo." });
        }

        res.status(200).json({
            mensaje: "Producto actualizado exitosamente.",
            producto: productoActivoActualizado
        });

    } catch (error) {
        console.error("Error en actualizar estado de producto:", error.message);
        res.status(500).json({ error: "No se pudo procesar el producto." });
    }
};
