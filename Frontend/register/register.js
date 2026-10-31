/* ============================================================
   Aternos — registro de usuario CLIENTE
   Campos según Backend/baseDatos/DAOs/usuarioDao.js:
   { nombre, email, contrasenia, telefono }  → el backend
   asigna rol = "cliente" y hasheará la contraseña (ver su nota).

   "confirmar" se valida solo acá; no se envía al backend.

   <MODO SIMULADO> Sin backend, el registro valida los datos acá,
   arma la sesión local { nombre, rol: "cliente" } (sesion.js) y
   redirige a ../vistaCliente/.

   TODO (backend): reemplazar la SIMULACIÓN del submit por:
     fetch("/api/auth/register", { method: "POST" ... })
     usando { nombre, email, contrasenia, telefono } y, si responde
     ok, redirigir a ../login/.
   ============================================================ */

const form = document.getElementById("formRegistro");
const campos = {
  nombre: document.getElementById("nombre"),
  email: document.getElementById("email"),
  contrasenia: document.getElementById("contrasenia"),
  confirmar: document.getElementById("confirmar"),
  telefono: document.getElementById("telefono"),
};
const mensaje = document.getElementById("mensaje");
const botonEnviar = form.querySelector("button[type=submit]");

/* ---------- Sesión (SIMULADA, localStorage) ----------
   TODO (backend): al conectar el servidor no hace falta crear
   sesión acá; el registro haría POST y redirigiría a ../login/ */
const CLAVE_SESION = "aternos_sesion";

function guardarSesion(nombre, rol) {
  localStorage.setItem(CLAVE_SESION, JSON.stringify({ nombre, rol }));
}

/* ---------- Mostrar / ocultar contraseña (los dos campos) ---------- */
[[ document.getElementById("togglePass"), campos.contrasenia ],
 [ document.getElementById("toggleConfirmar"), campos.confirmar ]]
.forEach(([btn, input]) => {
  btn.addEventListener("click", () => {
    const oculta = input.type === "password";
    input.type = oculta ? "text" : "password";
    btn.setAttribute("aria-label", oculta ? "Ocultar contraseña" : "Mostrar contraseña");
  });
});

/* ---------- Mensajes ---------- */
function mostrarError(texto) {
  mensaje.textContent = texto;
  mensaje.className = "mensaje mensaje-error";
}

function limpiarMensaje() {
  mensaje.textContent = "";
  mensaje.className = "mensaje oculto";
}

function marcarInvalidos(...nombres) {
  for (const [nombre, input] of Object.entries(campos)) {
    input.classList.toggle("invalido", nombres.includes(nombre));
  }
}

/* ---------- Validación ---------- */
function validar() {
  const nombre = campos.nombre.value.trim();
  const email = campos.email.value.trim();
  const pass = campos.contrasenia.value;
  const confirmar = campos.confirmar.value;
  const telefono = campos.telefono.value.trim();

  const emailValido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  if (nombre === "" || nombre.length < 3) {
    marcarInvalidos("nombre");
    mostrarError("El nombre debe tener al menos 3 caracteres.");
    return null;
  }
  if (!emailValido) {
    marcarInvalidos("email");
    mostrarError("Ingresá un email válido.");
    return null;
  }
  if (pass.length < 8) {
    marcarInvalidos("contrasenia");
    mostrarError("La contraseña debe tener al menos 8 caracteres.");
    return null;
  }
  if (pass !== confirmar) {
    marcarInvalidos("confirmar");
    mostrarError("Las contraseñas no coinciden.");
    return null;
  }
  if (telefono !== "" && !/^[\d\s()+-]{6,20}$/.test(telefono)) {
    marcarInvalidos("telefono");
    mostrarError("El teléfono no parece válido (ej: 8888-8888).");
    return null;
  }

  marcarInvalidos();
  return { nombre, email, contrasenia: pass, telefono };
}

/* ---------- Envío ---------- */
form.addEventListener("submit", async (e) => {
  e.preventDefault();
  limpiarMensaje();

  const datos = validar();
  if (!datos) return;

  // Si el teléfono va vacío, enviar null (el backend es opcional)
  if (datos.telefono === "") datos.telefono = null;

  // >> TODO (backend): descomentar esto y borrar la SIMULACIÓN de abajo <<
  //
  // botonEnviar.disabled = true;
  // try {
  //   const res = await fetch("/api/auth/register", {
  //     method: "POST",
  //     headers: { "Content-Type": "application/json" },
  //     body: JSON.stringify(datos),   // { nombre, email, contrasenia, telefono }
  //   });
  //   if (!res.ok) throw new Error();
  //   // Cuenta creada → el usuario inicia sesión (el backend asigna rol "cliente"):
  //   window.location.href = "../login/login.html?registrado=1";
  // } catch {
  //   botonEnviar.disabled = false;
  //   mostrarError("No se pudo crear la cuenta (email duplicado o servidor apagado).");
  // }

  // >>> SIMULACIÓN <<< (sin backend): creamos la cuenta "en memoria"
  // (guardamos algo solo para que las vistas privadas sepan que
  // recién pasaste por el registro) y auto-iniciamos sesión como cliente.
  botonEnviar.disabled = true;
  guardarSesion(datos.nombre, "cliente");
  window.location.href = "../vistaCliente/vistaCliente.html";
});
