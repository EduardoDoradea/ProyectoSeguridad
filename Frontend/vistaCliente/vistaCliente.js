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
  const btnCarrito = document.getElementById("navBtnCarrito"); 
  const sesion = obtenerSesion();

  if (sesion) {
    if (contenedor) {
      contenedor.innerHTML = `
        <span class="chip-sesion">
          <strong>${escapeHtml(sesion.nombre)}</strong>
          <span class="rol">${escapeHtml(sesion.rol.toUpperCase())}</span>
        </span>
        <button class="btn-salir" onclick="cerrarSesion()">Salir</button>
      `;
    }

    if (sesion.rol.toLowerCase() === "comprador" || sesion.rol === "cliente") {
      if (btnCarrito) btnCarrito.style.display = "inline-block";
    }
  } else {
    if (contenedor) {
      contenedor.innerHTML = `<a class="nav-link" href="../login/login.html">Iniciar sesión</a>`;
    }
  }
}

function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = String(texto ?? "");
  return div.innerHTML;
}

function iniciar() {
  const sesion = obtenerSesion();
  const saludo = document.getElementById("saludo");
  if (saludo) {
      saludo.textContent = sesion ? `¡Hola, ${sesion.nombre}!` : "Mi cuenta";
  }
  pintarChipSesion();
}

iniciar();