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

/* ---------- Mostrar / ocultar contraseña ---------- */
togglePass.addEventListener("click", () => {
  const oculta = campoPass.type === "password";
  campoPass.type = oculta ? "text" : "password";
  togglePass.setAttribute("aria-label", oculta ? "Ocultar contraseña" : "Mostrar contraseña");
});

/* ---------- Formato automático del email (Carnet UCA) ---------- */
campoEmail.addEventListener("input", function (e) {
  // Extraer solo los números de lo que haya antes del @ (máximo 8 dígitos)
  let numeros = this.value.split("@")[0].replace(/\D/g, "").substring(0, 8);

  // Si el usuario está borrando (Backspace) dentro del dominio "@uca.edu.sv",
  // borramos el 8vo dígito.
  if (
    e.inputType === "deleteContentBackward" &&
    numeros.length === 8 &&
    !this.value.endsWith("@uca.edu.sv")
  ) {
    numeros = numeros.slice(0, 7);
  }

  // Al llegar a los 8 dígitos, autocompletar con @uca.edu.sv
  if (numeros.length === 8) {
    this.value = numeros + "@uca.edu.sv";
  } else {
    this.value = numeros;
  }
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

  // --- Inicio de validaciones específicas del correo ---
  const partesEmail = email.split('@');
  const esCorreoValido =
    partesEmail.length === 2 &&
    partesEmail[1] === 'uca.edu.sv' &&
    partesEmail[0].length === 8 &&
    !isNaN(partesEmail[0]) &&
    partesEmail[0][0] === '0' &&
    parseInt(partesEmail[0].slice(-2), 10) <= 26;

  campoEmail.classList.toggle("invalido", !esCorreoValido);
  campoPass.classList.toggle("invalido", pass === "");

  if (!esCorreoValido) {
    mostrarError("Ingresá un carnet UCA válido (ej: 00123426@uca.edu.sv).");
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

  botonEnviar.disabled = true;
  try {
    const res = await fetch("http://localhost:3000/api/usuario/inicioSesion", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(datos),
    });
    if (!res.ok) throw new Error();
    const { rol, nombre, token } = await res.json();

    guardarSesion(nombre, rol, token);

    window.location.href = rutaSegunRol(rol);
  } catch {
    botonEnviar.disabled = false;
    mostrarError("Email o contraseña incorrectos (o el servidor no está encendido).");
  }
});

/* ---------- Utilidades ---------- */
function rutaSegunRol(rol) {
  switch (rol) {
    case "vendedor": return "../vistaVenta/vistaVenta.html";
    case "admin": return "../vistaAdmin/vistaAdmin.html";
    default: return "../vistaCliente/vistaCliente.html";
  }
}

// Agrega esta función que faltaba: esto se maneja con el localstorage del navegador
function guardarSesion(nombre, rol, token) {
  const sesion = {
    nombre: nombre,
    rol: rol,
    token: token
  };

  localStorage.setItem("aternos_sesion", JSON.stringify(sesion));
}