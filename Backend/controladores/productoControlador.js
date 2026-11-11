import * as productoDao from "../baseDatos/DAOs/productoDao.js";


export const getProductos = async (req, res) => {
    try {

        console.log("--- DEBUG MOSTRAR PRODUCTOS PUBLICO ---");

        const productos = await productoDao.mostrarProductos();

        const productosConUrl = productos.map(producto => ({
            ...producto,
            imagen: `http://localhost:3000/uploads/${producto.imagen}`
        }));

        res.status(200).json({ mensaje: "Productos encontrados exitosamente.", productos: productosConUrl });

    } catch (error) {
        console.error("Error en encontrar productos:", error);
        res.status(500).json({ error: "No se pudo encontrar los productos." });
    }
};

export const getProductosAdmin = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para mirar los productos del administrador." });
        }
        console.log("--- DEBUG MOSTRAR PRODUCTOS ADMIN ---");

        const productos = await productoDao.mostrarProductosAdmin();

        const productosConUrl = productos.map(producto => ({
            ...producto,
            imagen: `http://localhost:3000/uploads/${producto.imagen}`
        }));

        res.status(200).json({ mensaje: "Productos encontrados exitosamente.", productos: productosConUrl });

    } catch (error) {
        console.error("Error en encontrar productos:", error);
        res.status(500).json({ error: "No se pudo encontrar los productos." });
    }
};

export const getProductosVendedor = async (req, res) => {
    try {
        if (req.user.rol !== "vendedor") {
            return res.status(403).json({ error: "No tienes acceso para mirar los productos del vendedor." });
        }
        console.log("--- DEBUG MOSTRAR PRODUCTOS VENDEDOR ---");

        const idVendedor = req.user.idUsuario;

        const productos = await productoDao.mostrarProductosVendedor(idVendedor);

        const productosConUrl = productos.map(producto => ({
            ...producto,
            imagen: `http://localhost:3000/uploads/${producto.imagen}`
        }));

        res.status(200).json({
            mensaje: "Productos encontrados exitosamente.",
            productos: productosConUrl
        });

    } catch (error) {
        console.error("Error en encontrar productos del vendedor:", error);
        res.status(500).json({ error: "No se pudo encontrar los productos." });
    }
};

export const getProductoByNombre = async (req, res) => {
    try {

        const { nombre } = req.body;

        console.log("--- DEBUG BUSCAR PRODUCTO ---");
        console.log("Nombre recibido del front:", nombre);

        if (!nombre) {
            return res.status(404).json({ error: "Debes proporcionar un nombre para buscar." });
        }

        const productoNombre = await productoDao.buscarProducto({ nombreProducto: nombre });

        res.status(200).json({
            mensaje: "Producto encontrado exitosamente.",
            productoNombre: productoNombre
        });

    } catch (error) {
        console.error("Error en encontrar productos:", error);
        res.status(500).json({ error: "No se pudo encontrar el producto." });
    }
};


export const getProductoByNombreAdmin = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para buscar todos los productos." });
        }

        const { nombre } = req.body;

        console.log("--- DEBUG BUSCAR PRODUCTO ADMIN ---");
        console.log("Nombre recibido del front:", nombre);

        if (!nombre) {
            return res.status(404).json({ error: "Debes proporcionar un nombre para buscar." });
        }

        const productoNombre = await productoDao.buscarProductoAdmin({ nombreProducto: nombre });

        res.status(200).json({
            mensaje: "Producto encontrado exitosamente.",
            productoNombre: productoNombre
        });

    } catch (error) {
        console.error("Error en encontrar productos:", error);
        res.status(500).json({ error: "No se pudo encontrar el producto." });
    }
};

export const postProducto = async (req, res) => {
    try {
        if (req.user.rol !== "vendedor" && req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para insertar el producto." });
        }
        console.log("--- DEBUG INSERTAR PRODUCTO ---");

        console.log("Datos del texto (req.body):", req.body);
        console.log("Datos de la imagen (req.file):", req.file);

        if (!req.file) {
            return res.status(400).json({ message: "La imagen es obligatoria y debe ser PNG o JPG." });
        }

        const registroProducto = {
            nombre: req.body.nombre,
            descripcion: req.body.descripcion,
            stock: req.body.stock,
            precio: req.body.precio,
            imagen: req.file.filename,
            idVendedor: req.user.idUsuario
        };

        const stockNum = Number(req.body.stock);
        const precioNum = Number(req.body.precio);

        if (stockNum < 0 || precioNum < 0) {
            return res.status(403).json({ error: "No se pueden ingresar numeros negativos en stock ni precio." })
        }

        const productoInsertado = await productoDao.insertarProducto(registroProducto);

        res.status(201).json({
            mensaje: "Producto registrado exitosamente.",
            productoInsertado
        });

    } catch (error) {
        console.error("Error en producto:", error);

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

        console.log("--- DEBUG ACTUALIZAR PRODUCTO ---");

        const { idProducto } = req.params;

        const { nombre, descripcion, stock, precio } = req.body;

        const stockNum = Number(stock);
        const precioNum = Number(precio);
        if (stockNum < 0 || precioNum < 0) {
            return res.status(400).json({ error: "No se pueden ingresar números negativos." });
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
        console.error("Error en producto:", error);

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

        console.log("--- DEBUG ACTUALIZAR PRODUCTO ATRIBUTO ACTIVO ---");

        const { idProducto } = req.params;

        const { activo } = req.body;

        console.log(activo, idProducto);

        if (typeof activo !== "boolean") {
            return res.status(400).json({ error: "Se espera un valor de verdadero o falso. " })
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
        console.error("Error en producto:", error);
        res.status(500).json({ error: "No se pudo procesar el producto." });
    }
};

