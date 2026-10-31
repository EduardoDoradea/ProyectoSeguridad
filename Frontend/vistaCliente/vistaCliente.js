/* ============================================================
   Aternos — vista cliente
   Guardia de sesión + chip en el header. SIMULADA con
   localStorage (la sesión real la creará el backend enrollando
   una cookie/token al hacer login).
   TODO (backend, cuando haya facturas): sustituir el mensaje
   vacío por fetch GET de las facturas (Backend/facturaDao.js).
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
  const saludo = document.getElementById("saludo");
  saludo.textContent = sesion ? `¡Hola, ${sesion.nombre}!` : "Mi cuenta";
  pintarChipSesion();
}

iniciar();
