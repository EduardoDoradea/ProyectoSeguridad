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
  try { return JSON.parse(localStorage.getItem(CLAVE_SESION)); }
  catch { return null; }
}

function cerrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
  window.location.href = "index.html"; // misma carpeta: recargamos la tienda
}

/* ============================================================
   Carga
   ============================================================ */

function cargarProductos() {
  // SIMULACIÓN: mismos datos que guarda vistaVenta.
  try {
    productos = JSON.parse(localStorage.getItem("aternos_productos")) ?? [];
  } catch {
    productos = [];
  }
  pintarProductos();
}

/* ============================================================
   Pintado de tarjetas
   ============================================================ */

function pintarProductos() {
  grilla.innerHTML = "";
  seccionVacia.classList.toggle("oculto", productos.length > 0);

  productos.forEach((p) => grilla.appendChild(crearTarjeta(p)));
}

function crearTarjeta({ nombre, descripcion, stock, precio, imagen }) {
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
      <div class="producto-datos">
        <span class="stock ${claseStock}">${textoStock}</span>
        <span class="producto-precio">${formatearPrecio(precio)}</span>
      </div>
    </div>`;
  return tarjeta;
}

function formatearPrecio(precio) {
  return `$${Number(precio).toFixed(2)}`;
}

function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = String(texto);
  return div.innerHTML;
}

/* ---------- Arranque ---------- */

// Chip de sesión: si hay sesión activa mostramos usuario + rol y
// "Salir"; sin sesión dejamos los links de Iniciar sesión / Registrarse.
(function pintarSesionEnTienda() {
  const contenedor = document.getElementById("navSesion");
  const sesion = obtenerSesion();
  if (!sesion) return;

  contenedor.innerHTML = `
    <span class="chip-sesion">
      <strong>${escapeHtml(sesion.nombre)}</strong>
      <span class="rol">${escapeHtml(sesion.rol)}</span>
    </span>
    <button class="btn-salir" onclick="cerrarSesion()">Salir</button>`;
})();

// Comunicación en vivo: si el vendedor publica/borra desde otra
// pestaña, la tienda se refresca sola.
window.addEventListener("storage", (e) => {
  if (e.key === "aternos_productos") cargarProductos();
});

cargarProductos();
