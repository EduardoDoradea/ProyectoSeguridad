/* ============================================================
   Aternos — login
   ------------------------------------------------------------
   <MODO SIMULADO> Sin backend, la sesión se guarda en
   localStorage y se redirige según el rol elegido en el select
   del formulario (helpers de sesión definidos acá abajo).

   TODO (backend): cuando el servidor esté listo:
   - Quitar el <select id="rol"> de login.html.
   - Activar el bloque de fetch y BORRAR la parte de simulación
     marcada con >>> SIMULACIÓN <<< en el submit.
   - El rol vendrá en la respuesta del backend, y la sesión en
     la cookie/token, no en localStorage.
   ============================================================ */

const form = document.getElementById("formLogin");
const campoEmail = document.getElementById("email");
const campoPass = document.getElementById("contrasenia");
const togglePass = document.getElementById("togglePass");
const mensaje = document.getElementById("mensaje");
const botonEnviar = form.querySelector("button[type=submit]");

/* ---------- Sesión (SIMULADA, localStorage) ----------
   TODO (backend): la sesión real la crea el servidor con una
   cookie o token; guardarSesion sería reemplazado por la
   respuesta del fetch de login. */
const CLAVE_SESION = "aternos_sesion";

function guardarSesion(nombre, rol) {
  localStorage.setItem(CLAVE_SESION, JSON.stringify({ nombre, rol }));
}

/* ---------- Mostrar / ocultar contraseña ---------- */
togglePass.addEventListener("click", () => {
  const oculta = campoPass.type === "password";
  campoPass.type = oculta ? "text" : "password";
  togglePass.setAttribute("aria-label", oculta ? "Ocultar contraseña" : "Mostrar contraseña");
});

/* ---------- Mostrar mensaje de error ---------- */
function mostrarError(texto) {
  mensaje.textContent = texto;
  mensaje.className = "mensaje mensaje-error";
}

function limpiarMensaje() {
  mensaje.textContent = "";
  mensaje.className = "mensaje oculto";
}

/* ---------- Validación ---------- */
function validar() {
  const email = campoEmail.value.trim();
  const pass = campoPass.value;

  campoEmail.classList.toggle("invalido", email === "" || !email.includes("@"));
  campoPass.classList.toggle("invalido", pass === "");

  if (email === "" || !email.includes("@")) {
    mostrarError("Ingresá un email válido.");
    return null;
  }
  if (pass === "") {
    mostrarError("Ingresá tu contraseña.");
    return null;
  }
  return { email, contrasenia: pass };
}

/* ---------- Envío ---------- */
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  limpiarMensaje();

  const datos = validar();
  if (!datos) return;

  // >> TODO (backend): descomentar esto y borrar la SIMULACIÓN de abajo <<
  //
  // botonEnviar.disabled = true;
  // try {
  //   const res = await fetch("/api/auth/login", {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify(datos),
  //   });
  //   if (!res.ok) throw new Error();
  //   const { rol, nombre } = await res.json();
  //   // La sesión real la crea el backend (cookie/token).
  //   window.location.href = rutaSegunRol(rol, nombre);
  // } catch {
  //   botonEnviar.disabled = false;
  //   mostrarError("Email o contraseña incorrectos (o el servidor no está encendido).");
  // }

  // >>> SIMULACIÓN <<< (sin backend): creamos la sesión local
  // y redirigimos a la vista correspondiente al rol elegido.
  botonEnviar.disabled = true;
  const rol = document.getElementById("rol").value;
  const nombre = emailAnombre(datos.email);
  guardarSesion(nombre, rol);
  window.location.href = rutaSegunRol(rol, nombre);
});

/* ---------- Utilidades ---------- */
function rutaSegunRol(rol) {
  switch (rol) {
    case "vendedor": return "../vistaVenta/vistaVenta.html";
    case "admin":    return "../vistaAdmin/vistaAdmin.html";
    default:         return "../vistaCliente/vistaCliente.html";
  }
}

// SIMULACIÓN: dedicimos un nombre provisorio a partir del email
// solo para el chip de sesión (con backend, vendrá de la BD).
function emailAnombre(email) {
  return email.split("@")[0];
}
