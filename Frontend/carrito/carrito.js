/* ============================================================
   Aternos — vista carrito (solo rol "cliente")
   - Muestra lo que el cliente agregó en la tienda (carritoDatos.js).
   - GET  /api/producto/productos     → precio y stock vigentes
   - GET  /api/factura/metodos-pago   → opciones de pago
   - POST /api/factura/crear          → { FK_idMetodoPago, totalPagar, productos[] }
     (el id del usuario lo toma el backend del token)
   Usa ../api.js (apiFetch, exigirRol) y ../carritoDatos.js.
   ============================================================ */

const carritoVacio = document.getElementById("carritoVacio");
const carritoContenido = document.getElementById("carritoContenido");
const listaCarrito = document.getElementById("listaCarrito");
const resumenUnidades = document.getElementById("resumenUnidades");
const resumenTotal = document.getElementById("resumenTotal");
const selectPago = document.getElementById("metodoPago");
const btnComprar = document.getElementById("btnComprar");
const btnVaciar = document.getElementById("btnVaciar");
const mensaje = document.getElementById("mensaje");
const compraExitosa = document.getElementById("compraExitosa");
const textoFactura = document.getElementById("textoFactura");

let catalogo = [];           // productos tal como están HOY en el backend
let catalogoCargado = false;

function escapeHtml(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

const formatear = (n) => `$${Number(n).toFixed(2)}`;

function mostrar(texto, tipo) {
  mensaje.textContent = texto;
  mensaje.className = `mensaje ${tipo === "error" ? "mensaje-error" : "mensaje-exito"}`;
}

function ocultarMensaje() {
  mensaje.className = "mensaje oculto";
  mensaje.textContent = "";
}

function cerrarSesion() {
  localStorage.removeItem("aternos_sesion");
  window.location.href = "../index/index.html";
}

function manejarError(error) {
  if (/token/i.test(error.message)) {
    localStorage.removeItem("aternos_sesion");
    window.location.replace("../login/login.html");
    return;
  }
  mostrar(error.message, "error");
}

function pintarChipSesion() {
  const contenedor = document.getElementById("chipSesion");
  const sesion = JSON.parse(localStorage.getItem("aternos_sesion") || "null");
  if (!contenedor || !sesion) return;
  contenedor.innerHTML = `
    <div class="usuario-info-top">
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icono-user"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
      <span class="chip-sesion">
        <strong>${escapeHtml(sesion.nombre)}</strong>
        <span class="rol">${escapeHtml(String(sesion.rol).toUpperCase())}</span>
      </span>
    </div>
    <button class="btn-salir" onclick="cerrarSesion()">Salir</button>`;
}

// ==========================================
// MENÚ RESPONSIVO 
// ==========================================
document.addEventListener("DOMContentLoaded", () => {
  const btnHamburguesa = document.getElementById("btnHamburguesa");
  const navMenu = document.getElementById("navMenu");
  const navSesion = document.getElementById("chipSesion");

  if (btnHamburguesa) {
    btnHamburguesa.addEventListener("click", () => {
      if (navMenu) navMenu.classList.toggle("mostrar-menu");
      if (navSesion) navSesion.classList.toggle("mostrar-menu");
    });
  }
});

/* Compara el carrito guardado con el backend y lo corrige:
   - producto borrado o agotado → se quita
   - cantidad mayor al stock    → se baja al stock
   - precio/nombre/imagen distintos → se actualizan
   Devuelve la lista de avisos para el usuario (vacía si no cambió nada importante). */
async function sincronizarConCatalogo() {
  const respuesta = await apiFetch("/producto/productos");
  catalogo = respuesta.productos || [];
  catalogoCargado = true;

  const avisos = [];
  const vigentes = [];

  leerCarrito().forEach((item) => {
    const actual = productoActual(item.idProducto);
    if (!actual) {
      avisos.push(`«${item.nombre}» ya no está disponible y se quitó del carrito.`);
      return;
    }
    const stock = Number(actual.stock);
    if (stock <= 0) {
      avisos.push(`«${actual.nombre}» se agotó y se quitó del carrito.`);
      return;
    }
    let cantidad = item.cantidad;
    if (cantidad > stock) {
      avisos.push(`De «${actual.nombre}» solo quedan ${stock}; ajustamos la cantidad.`);
      cantidad = stock;
    }
    const precio = Number(actual.precio);
    if (precio !== Number(item.precio)) {
      avisos.push(`El precio de «${actual.nombre}» cambió a ${formatear(precio)}.`);
    }
    vigentes.push({
      idProducto: item.idProducto,
      nombre: actual.nombre,
      precio,
      imagen: actual.imagen || "",
      cantidad,
    });
  });

  guardarCarrito(vigentes);
  return avisos;
}

function pintar() {
  const items = leerCarrito();
  const hay = items.length > 0;

  carritoVacio.classList.toggle("oculto", hay);
  carritoContenido.classList.toggle("oculto", !hay);

  listaCarrito.innerHTML = "";
  items.forEach((item) => listaCarrito.appendChild(crearLinea(item)));

  const unidades = items.reduce((s, i) => s + i.cantidad, 0);
  const total = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  resumenUnidades.textContent = String(unidades);
  resumenTotal.textContent = formatear(total);

  btnComprar.disabled = !hay || !catalogoCargado;
  actualizarContadorCarrito();
}

function crearLinea(item) {
  const stock = stockDe(item);
  const li = document.createElement("li");
  li.className = "item-carrito";
  li.dataset.id = item.idProducto;

  li.innerHTML = `
    ${item.imagen
      ? `<img src="${escapeHtml(item.imagen)}" alt="${escapeHtml(item.nombre)}">`
      : `<div class="sin-imagen">Sin imagen</div>`}
    <div class="item-info">
      <span class="item-nombre">${escapeHtml(item.nombre)}</span>
      <span class="item-detalle">${formatear(item.precio)} c/u${catalogoCargado ? ` · Stock: ${stock}` : ""}</span>
      <div class="cantidad">
        <button type="button" data-accion="restar" aria-label="Quitar una unidad" ${item.cantidad <= 1 ? "disabled" : ""}>−</button>
        <span>${item.cantidad}</span>
        <button type="button" data-accion="sumar" aria-label="Agregar una unidad" ${item.cantidad >= stock ? "disabled" : ""}>+</button>
      </div>
    </div>
    <div class="item-lado">
      <span class="item-subtotal">${formatear(item.precio * item.cantidad)}</span>
      <button type="button" class="btn-quitar" data-accion="quitar">Quitar</button>
    </div>`;

  // Si la imagen no carga, se cambia por un recuadro.
  const img = li.querySelector("img");
  if (img) {
    img.addEventListener("error", () => {
      const vacio = document.createElement("div");
      vacio.className = "sin-imagen";
      vacio.textContent = "Sin imagen";
      img.replaceWith(vacio);
    });
  }
  return li;
}

function cambiarCantidad(idProducto, delta) {
  const items = leerCarrito();
  const item = items.find((i) => String(i.idProducto) === String(idProducto));
  if (!item) return;
  const nueva = item.cantidad + delta;
  if (nueva < 1 || nueva > stockDe(item)) return;
  item.cantidad = nueva;
  guardarCarrito(items);
  pintar();
}

function quitarDelCarrito(idProducto) {
  guardarCarrito(leerCarrito().filter((i) => String(i.idProducto) !== String(idProducto)));
  pintar();
}

listaCarrito.addEventListener("click", (e) => {
  const boton = e.target.closest("button[data-accion]");
  if (!boton) return;
  ocultarMensaje();
  const id = boton.closest("li").dataset.id;
  const accion = boton.dataset.accion;
  if (accion === "sumar") cambiarCantidad(id, 1);
  else if (accion === "restar") cambiarCantidad(id, -1);
  else if (accion === "quitar") quitarDelCarrito(id);
});

btnVaciar.addEventListener("click", () => {
  if (!confirm("¿Vaciar todo el carrito?")) return;
  ocultarMensaje();
  guardarCarrito([]);
  pintar();
});

async function cargarMetodosPago() {
  const respuesta = await apiFetch("/factura/metodos-pago");
  const metodos = respuesta.metodosPago || [];
  selectPago.innerHTML = metodos
    .map((m) => `<option value="${escapeHtml(m.idMetodoPago)}">${escapeHtml(m.tipo)}</option>`)
    .join("");
}

btnComprar.addEventListener("click", async () => {
  ocultarMensaje();

  // --- VALIDACIÓN ESTRICTA DE ROL AL HACER CLIC ---
  const sesion = JSON.parse(localStorage.getItem("aternos_sesion") || "null");
  const rol = sesion ? sesion.rol.toLowerCase() : "";

  if (rol !== "comprador" && rol !== "cliente") {
    mostrar("Acceso denegado: Solo los usuarios con rol de 'Comprador' pueden generar facturas.", "error");
    return;
  }
  // ------------------------------------------------

  if (leerCarrito().length === 0) {
    mostrar("Tu carrito está vacío.", "error");
    return;
  }
  if (!selectPago.value) {
    mostrar("Elige un método de pago.", "error");
    return;
  }

  btnComprar.disabled = true;
  try {
    // Justo antes de comprar se revisa de nuevo el backend. Si algo cambió,
    // se muestra al usuario y NO se compra hasta que lo revise.
    const avisos = await sincronizarConCatalogo();
    if (avisos.length > 0) {
      pintar();
      mostrar(`Tu carrito cambió: ${avisos.join(" ")} Revísalo y vuelve a pulsar «Finalizar compra».`, "error");
      return;
    }

    const items = leerCarrito();
    const total = Math.round(items.reduce((s, i) => s + i.precio * i.cantidad, 0) * 100) / 100;

    const respuesta = await apiFetch("/factura/crear", {
      method: "POST",
      body: JSON.stringify({
        FK_idMetodoPago: Number(selectPago.value),
        totalPagar: total,
        productos: items.map((i) => ({
          FK_idProducto: i.idProducto,
          cantidadProducto: i.cantidad,
          precioProducto: i.precio,
        })),
      }),
    });

    guardarCarrito([]);
    mostrarCompraExitosa(respuesta.facturaInsertada);
  } catch (error) {
    manejarError(error);
  } finally {
    btnComprar.disabled = leerCarrito().length === 0 || !catalogoCargado;
  }
});

function mostrarCompraExitosa(factura) {
  carritoVacio.classList.add("oculto");
  carritoContenido.classList.add("oculto");
  compraExitosa.classList.remove("oculto");
  textoFactura.textContent =
    `Factura #${factura.idFactura} · Total ${formatear(factura.totalPagar)}`;
  actualizarContadorCarrito();
}

async function iniciar() {
  document.querySelector("main").hidden = false;
  pintarChipSesion();
  pintar();   // primero lo guardado; luego se corrige con el backend
  try {
    const [avisos] = await Promise.all([sincronizarConCatalogo(), cargarMetodosPago()]);
    pintar();
    if (avisos.length > 0) mostrar(avisos.join(" "), "error");
  } catch (error) {
    pintar();
    manejarError(error);
  }
}

if (exigirRol("cliente")) iniciar();

function productoActual(idProducto) {
  return catalogo.find(
    (producto) =>
      String(producto.idProducto) === String(idProducto)
  ) || null;
}

function stockDe(item) {
  const actual = productoActual(item.idProducto);

  return actual ? Number(actual.stock) : 0;
}