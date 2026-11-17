import * as productoDao from "../baseDatos/DAOs/productoDao.js";

export const getProductos = async (req, res) => {
    try {
        const productos = await productoDao.mostrarProductos();

        const productosConUrl = productos.map(producto => ({
            ...producto,
            imagen: `/uploads/${producto.imagen}`
        }));

        res.status(200).json({ mensaje: "Productos encontrados exitosamente.", productos: productosConUrl });

    } catch (error) {
        console.error("Error en encontrar productos:", error.message);
        res.status(500).json({ error: "No se pudo encontrar los productos." });
    }
};

export const getProductosAdmin = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para mirar los productos del administrador." });
        }

        const productos = await productoDao.mostrarProductosAdmin();

        const productosConUrl = productos.map(producto => ({
            ...producto,
            imagen: `/uploads/${producto.imagen}`
        }));

        res.status(200).json({ mensaje: "Productos encontrados exitosamente.", productos: productosConUrl });

    } catch (error) {
        console.error("Error en encontrar productos:", error.message);
        res.status(500).json({ error: "No se pudo encontrar los productos." });
    }
};

export const getProductosVendedor = async (req, res) => {
    try {
        if (req.user.rol !== "vendedor") {
            return res.status(403).json({ error: "No tienes acceso para mirar los productos del vendedor." });
        }

        const idVendedor = req.user.idUsuario;
        const productos = await productoDao.mostrarProductosVendedor(idVendedor);

        const productosConUrl = productos.map(producto => ({
            ...producto,
            imagen: `/uploads/${producto.imagen}`
        }));

        res.status(200).json({
            mensaje: "Productos encontrados exitosamente.",
            productos: productosConUrl
        });

    } catch (error) {
        console.error("Error en encontrar productos del vendedor:", error.message);
        res.status(500).json({ error: "No se pudo encontrar los productos." });
    }
};

export const getProductoByNombre = async (req, res) => {
    try {
        const { nombre } = req.body || {};

        // Mitigación H-07: Validar estrictamente que 'nombre' sea un string válido (rechaza objetos/NoSQL payloads con 400)
        if (!nombre || typeof nombre !== "string" || nombre.trim().length === 0 || nombre.length > 100) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const productoNombre = await productoDao.buscarProducto({ nombreProducto: nombre.trim() });

        res.status(200).json({
            mensaje: "Producto encontrado exitosamente.",
            productoNombre: productoNombre
        });

    } catch (error) {
        console.error("Error en encontrar productos:", error.message);
        res.status(500).json({ error: "No se pudo encontrar el producto." });
    }
};

export const getProductoByNombreAdmin = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para buscar todos los productos." });
        }

        const { nombre } = req.body || {};

        // Mitigación H-07: Validación estricta de tipo string
        if (!nombre || typeof nombre !== "string" || nombre.trim().length === 0 || nombre.length > 100) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const productoNombre = await productoDao.buscarProductoAdmin({ nombreProducto: nombre.trim() });

        res.status(200).json({
            mensaje: "Producto encontrado exitosamente.",
            productoNombre: productoNombre
        });

    } catch (error) {
        console.error("Error en encontrar productos:", error.message);
        res.status(500).json({ error: "No se pudo encontrar el producto." });
    }
};

export const postProducto = async (req, res) => {
    try {
        if (req.user.rol !== "vendedor" && req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para insertar el producto." });
        }

        if (!req.file) {
            return res.status(400).json({ message: "La imagen es obligatoria y debe ser PNG o JPG." });
        }

        const stockNum = Number(req.body.stock);
        const precioNum = Number(req.body.precio);

        if (isNaN(stockNum) || isNaN(precioNum) || stockNum < 0 || precioNum < 0) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        const registroProducto = {
            nombre: req.body.nombre,
            descripcion: req.body.descripcion,
            stock: req.body.stock,
            precio: req.body.precio,
            imagen: req.file.filename,
            idVendedor: req.user.idUsuario
        };

        const productoInsertado = await productoDao.insertarProducto(registroProducto);

        res.status(201).json({
            mensaje: "Producto registrado exitosamente.",
            productoInsertado
        });

    } catch (error) {
        console.error("Error en producto:", error.message);

        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: "El archivo es demasiado grande. El límite máximo es 2MB." });
        }

        res.status(500).json({ error: "No se pudo procesar el producto." });
    }
};

export const putProducto = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para actualizar productos." });
        }

        const { idProducto } = req.params;
        const { nombre, descripcion, stock, precio } = req.body;

        const stockNum = Number(stock);
        const precioNum = Number(precio);
        if (isNaN(stockNum) || isNaN(precioNum) || stockNum < 0 || precioNum < 0) {
            return res.status(400).json({ error: "Datos inválidos." });
        }

        let imagenNueva;
        if (req.file) {
            imagenNueva = req.file.filename;
        }

        const datosProductoActualizar = {
            idProducto,
            nombre,
            descripcion,
            stock,
            precio,
            imagen: imagenNueva
        };

        const productoActualizado = await productoDao.actualizarProducto(datosProductoActualizar);

        if (!productoActualizado) {
            return res.status(404).json({ error: "Producto no encontrado o no tienes permiso para modificarlo." });
        }

        res.status(200).json({
            mensaje: "Producto actualizado exitosamente.",
            producto: productoActualizado
        });

    } catch (error) {
        console.error("Error en producto:", error.message);

        if (error.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({ error: "El archivo es demasiado grande. El límite máximo es 2MB." });
        }

        res.status(500).json({ error: "No se pudo procesar el producto." });
    }
};

export const putProductoActivo = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para actualizar productos." });
        }

        const { idProducto } = req.params;
        const { activo } = req.body;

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
        console.error("Error en producto:", error.message);
        res.status(500).json({ error: "No se pudo procesar el producto." });
    }
};
