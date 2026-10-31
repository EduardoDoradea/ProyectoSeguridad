/* ============================================================
   Aternos — vista admin
   SIMULADO: lee los datos de localStorage. TODO (backend):
   listar usuarios (usuarioDao.js), productos (productoDao.js)
   y facturas (facturaDao.js) por APIs.
   ============================================================ */

/* ---------- Sesión (SIMULADA) ---------- */
const CLAVE_SESION = "aternos_sesion";

function obtenerSesion() {
  try { return JSON.parse(localStorage.getItem(CLAVE_SESION)); }
  catch { return null; }
}

function cerrarSesion() {
  localStorage.removeItem(CLAVE_SESION);
  window.location.href = "../index/index.html";
}

function pintarChipSesion() {
  const contenedor = document.getElementById("chipSesion");
  if (!contenedor) return;
  const sesion = obtenerSesion();
  contenedor.innerHTML = sesion
    ? `<span class="chip-sesion"><strong>${escapeHtml(sesion.nombre)}</strong>
         <span class="rol">${escapeHtml(sesion.rol)}</span></span>
       <button class="btn-salir" onclick="cerrarSesion()">Salir</button>`
    : `<a class="nav-link" href="../login/login.html">Iniciar sesión</a>`;
}

function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = String(texto ?? "");
  return div.innerHTML;
}

function iniciar() {
  const sesion = obtenerSesion();
  if (sesion) {
    document.getElementById("sesionActual").textContent =
      `${sesion.nombre} (${sesion.rol})`;
  } else {
    document.getElementById("sesionActual").textContent = "sin sesión (modo simulado)";
  }
  refrescar();
}

function refrescar() {
  let productos = [];
  try {
    productos = JSON.parse(localStorage.getItem("aternos_productos")) ?? [];
  } catch { /* clave inexistente o corrupta */ }
  document.getElementById("conteoProductos").textContent = productos.length;
}

// Sincronización en vivo si otra pestaña publica/elimina productos
window.addEventListener("storage", (e) => {
  if (e.key === "aternos_productos") refrescar();
});

iniciar();
pintarChipSesion();
