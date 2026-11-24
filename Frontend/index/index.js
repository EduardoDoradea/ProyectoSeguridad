
/* ============================================================
   Aternos — tienda pública
   ------------------------------------------------------------
   <MODO SIMULADO> Sin base de datos conectada todavía.
   Los productos los publica el vendedor en ../vistaVenta/, que
   los guarda con la clave "aternos_productos" en localStorage;
   esta tienda los lee de la MISMA clave (comunicación entre
   vistas) y, si la tienda está abierta en otra pestaña, escucha
   el evento "storage" para refrescarse sola.

   TODO (backend): reemplazar cargarProductos() por
     fetch("/api/productos")
   y quitar el modo simulado. El chip de sesión también pasa a la
   cookie que genere el login.
   ============================================================ */

/** Productos en venta (nombre, descripcion, stock[int], precio, imagen) */
let productos = [];

const grilla = document.getElementById("grilla");
const seccionVacia = document.getElementById("vacio");

/* ---------- Sesión (SIMULADA, localStorage) ---------- */
const CLAVE_SESION = "aternos_sesion";

function obtenerSesion() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_SESION));
  } catch {
    return null;
  }
}

function cerrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
  window.location.href = "index.html";
}

/* ============================================================
   Carga
   ============================================================ */

async function cargarProductos() {
  try {
    const respuesta = await apiFetch("/producto/productos");

    productos = respuesta.productos || [];

    pintarProductos();

  } catch (error) {
    console.error("Error al cargar productos:", error);
    productos = [];
    pintarProductos();
  }
}

/* ============================================================
   Búsqueda de productos en la tienda
   ============================================================ */

async function buscarEnIndex() {
  const inputBuscar = document.getElementById("inputBuscarIndex");
  if (!inputBuscar) return;

  const nombre = inputBuscar.value.trim();

  if (!nombre) {
    cargarProductos();
    return;
  }

  grilla.innerHTML = `<div class="vacio" style="display: block;"><p>Buscando "${escapeHtml(nombre)}"...</p></div>`;
  seccionVacia.classList.add("oculto");

  try {
    const respuesta = await apiFetch("/producto/buscarProducto", {
      method: "POST",
      body: JSON.stringify({ nombre })
    });

    let dataExtraida = respuesta.productoNombre || respuesta.productos || respuesta;
    productos = Array.isArray(dataExtraida) ? dataExtraida : [dataExtraida];

    if (!productos || productos.length === 0 || !productos[0].idProducto) {
      productos = [];
    }

    pintarProductos();

  } catch (error) {
    console.error("Error al buscar producto:", error);
    productos = [];
    pintarProductos();

    grilla.innerHTML = `<div class="vacio" style="display: block;"><p style="color: var(--peligro);">No se encontró ningún producto con ese nombre.</p></div>`;
  }
}

/* ============================================================
   Pintado de tarjetas
   ============================================================ */

function pintarProductos() {
  grilla.innerHTML = "";
  seccionVacia.classList.toggle("oculto", productos.length > 0);

  productos.forEach((p) => grilla.appendChild(crearTarjeta(p)));
}

function crearTarjeta({
  idProducto,
  nombre,
  descripcion,
  stock,
  precio,
  imagen,
  carnet_vendedor
}) {
  const tarjeta = document.createElement("article");
  tarjeta.className = "producto";

  const agotado = Number(stock) <= 0;

  const claseStock = agotado ? "stock-agotado"
    : Number(stock) <= 5 ? "stock-bajo"
      : "stock-disponible";

  const textoStock = agotado ? "Agotado"
    : Number(stock) <= 5 ? `¡Solo ${stock}!`
      : `Stock: ${stock}`;

  tarjeta.innerHTML = `
    <div class="producto-imagen">
      ${imagen
      ? `<img src="${escapeHtml(imagen)}" alt="${escapeHtml(nombre)}"
                onerror="this.replaceWith(Object.assign(document.createElement('div'),
                  {className:'producto-imagen-placeholder', textContent:'Sin imagen'}))">`
      : `<div class="producto-imagen-placeholder">Sin imagen</div>`}
    </div>

    <div class="producto-cuerpo">
      <h3 class="producto-nombre">${escapeHtml(nombre)}</h3>
      <p class="producto-descripcion">${escapeHtml(descripcion)}</p>

      <p class="producto-vendedor">
        Vendedor: ${escapeHtml(carnet_vendedor || "Vendedor")}
      </p>

      <div class="producto-datos">
        <span class="stock ${claseStock}">${textoStock}</span>
        <span class="producto-precio">${formatearPrecio(precio)}</span>
      </div>
    </div>`;

  if (sesionEsCliente() && !agotado) {
    const boton = document.createElement("button");
    boton.type = "button";
    boton.className = "btn-agregar";
    boton.textContent = "Agregar al carrito";

    boton.addEventListener("click", () => {
      const resultado = agregarAlCarrito({
        idProducto,
        nombre,
        precio,
        imagen,
        stock
      });

      boton.textContent = resultado.ok
        ? "¡Agregado! ✓"
        : `Máximo disponible: ${resultado.maximo}`;

      actualizarContadorCarrito();

      setTimeout(() => {
        boton.textContent = "Agregar al carrito";
      }, 1500);
    });

    tarjeta.querySelector(".producto-cuerpo").appendChild(boton);
  }

  return tarjeta;
}

function formatearPrecio(precio) {
  return `$${Number(precio).toFixed(2)}`;
}

function obtenerNombreCorreo(correo) {
  return correo ? correo.split("@")[0] : "Vendedor";
}

function escapeHtml(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
}

/* ============================================================
   Control de sesión en la tienda
   ============================================================ */

// Chip de sesión y control de acceso en la barra de navegación
(function pintarSesionEnTienda() {
  const contenedor = document.getElementById("navSesion");
  const sesion = obtenerSesion();

  const btnAdmin = document.getElementById("navBtnAdmin");
  const btnVenta = document.getElementById("navBtnVenta");
  const btnCuenta = document.getElementById("navBtnCuenta");
  const btnCarrito = document.getElementById("navBtnCarrito");

  if (!sesion) return;

  let accionesHtml = `
    <div class="usuario-info-top">
      <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icono-user"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
      <span class="chip-sesion">
        <strong>${escapeHtml(sesion.nombre)}</strong>
        <span class="rol">${escapeHtml(sesion.rol.toUpperCase())}</span>
      </span>
    </div>
    <button class="btn-salir" onclick="cerrarSesion()">Salir</button>
  `;

  /* ---------- Lógica de roles ---------- */
  if (sesion.rol.toLowerCase() === "comprador" || sesion.rol === "cliente") {
    if (btnCuenta) btnCuenta.style.display = "inline-block";
    if (btnCarrito) btnCarrito.style.display = "inline-block";
    actualizarContadorCarrito();
  }
  else if (sesion.rol === "admin") {
    if (btnAdmin) btnAdmin.style.display = "inline-block";
  }
  else if (sesion.rol === "vendedor") {
    if (btnVenta) btnVenta.style.display = "inline-block";
  }

  if (contenedor) {
    contenedor.innerHTML = accionesHtml;
  }
})();

/* ============================================================
   Control de la sección "Comenzar ahora"
   ============================================================ */

function controlarPantallaInicial() {
  const sesion = obtenerSesion();

  // Seleccionamos toda la sección de invitación del HTML
  const invitacion = document.querySelector(".invitacion");

  if (!invitacion) return;

  // Si existe un token de sesión, ocultamos la sección
  invitacion.style.display = sesion?.token ? "none" : "";
}

/* ============================================================
   Arranque
   ============================================================ */

// Ejecutamos el control de la invitación
controlarPantallaInicial();

// Cargamos los productos
cargarProductos();

/* ============================================================
   MENÚ RESPONSIVO PARA CELULARES
   ============================================================ */

document.addEventListener("DOMContentLoaded", () => {
  const btnHamburguesa = document.getElementById("btnHamburguesa");
  const navMenu = document.getElementById("navMenu");
  const navSesion = document.getElementById("navSesion");

  if (btnHamburguesa) {
    btnHamburguesa.addEventListener("click", () => {
      if (navMenu) navMenu.classList.toggle("mostrar-menu");
      if (navSesion) navSesion.classList.toggle("mostrar-menu");
    });
  }
});
