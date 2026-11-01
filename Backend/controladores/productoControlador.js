import * as productoDao from "../baseDatos/DAOs/productoDao.js";

export const getProductos = async (req, res) => {
    try {

        console.log("--- DEBUG MOSTRAR PRODUCTOS ---");

        const productos = await productoDao.mostrarProductos();

        res.status(200).json({ mensaje: "Productos encontrados exitosamente.", productos });

    } catch (error) {
        console.error("Error en encontrar productos:", error);
        res.status(500).json({ error: "No se pudo encontrar los productos." });
    }
}

export const deleteProducto = async (req, res) => {
    try {
        if (req.user.rol !== "admin") {
            return res.status(403).json({ error: "No tienes acceso para eliminar el producto." });
        }

        const { idProducto } = req.params;
        console.log("Id del producto recibido del front por parametro:", idProducto);

        console.log("--- DEBUG ELIMINAR PRODUCTO ---");

        const productoEliminado = await productoDao.eliminarProducto({ idProducto });

        res.status(200).json({
            mensaje: "Producto eliminado exitosamente.",
            productoEliminado
        });

    } catch (error) {
        console.error("Error en eliminar produto:", error);
        res.status(500).json({ error: "No se pudo encontrar el producto para eliminar." });
    }
}

export const postProducto = async (req, res) => {
    try {
        console.log("--- DEBUG INSERTAR PRODUCTO ---");

        const registroProducto = req.body;

        const productoInsertado = await productoDao.insertarProducto(registroProducto);

        res.status(201).json({
            mensaje: "Producto registrado exitosamente.",
            productoInsertado
        });

    } catch (error) {
        console.error("Error en registro:", error);
        res.status(500).json({ error: "No se pudo insertar el producto." });
    }
}