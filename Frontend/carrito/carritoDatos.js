
function idUsuarioDeSesion() {
try {
    const sesion = JSON.parse(localStorage.getItem("aternos_sesion") || "null");
    if (!sesion || !sesion.token) return null;
    const payload = sesion.token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const id = JSON.parse(atob(payload)).idUsuario;
    return id === undefined ? null : id;
    } catch {
    return null;
    }
}

function sesionEsCliente() {
    try {
        const sesion = JSON.parse(localStorage.getItem("aternos_sesion") || "null");

        return !!sesion &&
            sesion.rol?.toLowerCase() === "comprador" ||
            !!sesion &&
            sesion.rol?.toLowerCase() === "cliente";

    } catch {
        return false;
    }
}


function claveCarrito() {
    const id = idUsuarioDeSesion();
    return id === null ? null : `aternos_carrito_${id}`;
}

function leerCarrito() {
    const clave = claveCarrito();
if (!clave) return [];
try {
    const datos = JSON.parse(localStorage.getItem(clave));
    return Array.isArray(datos) ? datos : [];
} catch {
    return [];
}
}

function guardarCarrito(items) {
    const clave = claveCarrito();
    if (clave) localStorage.setItem(clave, JSON.stringify(items));
}

/* Agrega unidades de un producto. producto = { idProducto, nombre, precio, imagen, stock }
Devuelve { ok: true, cantidad } o { ok: false, maximo } si se pasaría del stock. */
function agregarAlCarrito(producto, cantidad = 1) {
const items = leerCarrito();
const stock = Number(producto.stock);
const existente = items.find((i) => String(i.idProducto) === String(producto.idProducto));
const nueva = (existente ? existente.cantidad : 0) + cantidad;

if (!(nueva >= 1) || nueva > stock) return { ok: false, maximo: stock };

if (existente) {
    existente.cantidad = nueva;
} else {
    items.push({
      idProducto: producto.idProducto,
      nombre: producto.nombre,
      precio: Number(producto.precio),
      imagen: producto.imagen || "",
      cantidad: nueva,
    });
    }
    guardarCarrito(items);
    return { ok: true, cantidad: nueva };
}

function totalUnidadesCarrito() {
    return leerCarrito().reduce((suma, i) => suma + i.cantidad, 0);
}

function actualizarContadorCarrito() {
    const marca = document.getElementById("contadorCarrito");
    if (!marca) return;
    const unidades = totalUnidadesCarrito();
    marca.textContent = unidades > 0 ? String(unidades) : "";
}

