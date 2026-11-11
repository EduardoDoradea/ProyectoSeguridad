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

/* ---------- Mostrar / ocultar contraseña (los dos campos) ---------- */
[[document.getElementById("togglePass"), campos.contrasenia],
[document.getElementById("toggleConfirmar"), campos.confirmar]]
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

/* ---------- Formato automático del teléfono ---------- */

campos.telefono.addEventListener("input", function () {
  // Obtener únicamente los números
  let numero = this.value.replace(/\D/g, "");

  // Permitir solamente 8 dígitos
  numero = numero.substring(0, 8);

  // Agregar guion después del cuarto dígito
  if (numero.length > 4) {
    numero = numero.substring(0, 4) + "-" + numero.substring(4);
  }

  this.value = numero;
});

/* ---------- Formato automático del email (Carnet UCA) ---------- */
campos.email.addEventListener("input", function (e) {
  //Extraer solo los números de lo que haya antes del @ (máximo 8 dígitos)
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

/* ---------- Validación ---------- */
function validar() {
  const nombre = campos.nombre.value.trim();
  const email = campos.email.value.trim();
  const pass = campos.contrasenia.value;
  const confirmar = campos.confirmar.value;
  const telefono = campos.telefono.value.trim();

  if (nombre === "" || nombre.length < 3) {
    marcarInvalidos("nombre");
    mostrarError("El nombre debe tener al menos 3 caracteres.");
    return null;
  }

  // --- Inicio de validaciones específicas del correo ---
  const partesEmail = email.split('@');
  if (partesEmail.length !== 2 || partesEmail[1] !== 'uca.edu.sv') {
    marcarInvalidos("email");
    mostrarError("El correo debe terminar estrictamente en @uca.edu.sv");
    return null;
  }

  const carnet = partesEmail[0];
  if (carnet.length !== 8 || isNaN(carnet)) {
    marcarInvalidos("email");
    mostrarError("El carnet debe contener exactamente 8 números.");
    return null;
  }

  if (carnet[0] !== '0') {
    marcarInvalidos("email");
    mostrarError("El carnet debe empezar obligatoriamente con el número 0.");
    return null;
  }

  const anio = parseInt(carnet.slice(-2), 10);
  if (anio > 26) {
    marcarInvalidos("email");
    mostrarError(`Los últimos dos dígitos (${anio}) no pueden ser mayores a 26.`);
    return null;
  }
  // --- Fin de validaciones del correo ---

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
  if (telefono !== "" && !/^\d{4}-\d{4}$/.test(telefono)) {
    marcarInvalidos("telefono");
    mostrarError("El teléfono debe tener 8 dígitos (ej: 8888-8888).");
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

  botonEnviar.disabled = true;
  try {
    await apiFetch("/usuario/registro", {
      method: "POST",
      body: JSON.stringify(datos)
    });
    // Cuenta creada → el usuario inicia sesión (el backend asigna rol "cliente"):
    window.location.href = "../login/login.html?registrado=1";
  } catch {
    botonEnviar.disabled = false;
    mostrarError("No se pudo crear la cuenta (email duplicado o servidor apagado).");
  }
});
