/* ============================================================
   Aternos — vista admin
   ============================================================ */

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

  if (sesion) {
    if (sesion.rol !== "admin") {
      window.location.href = "../index/index.html";
      return;
    }
    contenedor.innerHTML = `
      <span class="chip-sesion">
        <strong>${escapeHtml(sesion.nombre)}</strong>
        <span class="rol">${escapeHtml(sesion.rol.toUpperCase())}</span>
      </span>
      <button class="btn-salir" onclick="cerrarSesion()">Salir</button>
    `;
  } else {
    window.location.href = "../login/login.html";
  }
}

function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = String(texto ?? "");
  return div.innerHTML;
}

// Alternar entre los paneles de info
function mostrarPanel(idPanel, botonClicado) {
  const paneles = document.querySelectorAll('.dashboard-panel');
  paneles.forEach(panel => panel.classList.add('oculto'));

  const botones = document.querySelectorAll('.btn-gestionar');
  botones.forEach(btn => btn.classList.remove('activo'));

  document.getElementById(idPanel).classList.remove('oculto');
  botonClicado.classList.add('activo');

  if (idPanel === 'panel-usuarios') {
    cargarUsuarios();
  }
}

// --- Lógica de Usuarios ---

async function cargarUsuarios() {
  const listaUsuarios = document.getElementById("listaUsuarios");
  const conteoUsuarios = document.getElementById("conteoUsuarios");

  listaUsuarios.innerHTML = `<div class="vacio"><p>Cargando usuarios...</p></div>`;

  try {
    const respuesta = await apiFetch("/usuario/usuarios");
    const usuarios = respuesta.usuarios;

    conteoUsuarios.textContent = usuarios.length;

    if (usuarios.length === 0) {
      listaUsuarios.innerHTML = `<div class="vacio"><p>No hay usuarios registrados en el sistema.</p></div>`;
      return;
    }

    listaUsuarios.innerHTML = "";
    usuarios.forEach(usuario => {
      const item = document.createElement('div');
      item.className = 'item';
      item.innerHTML = `
                <div>
                    <div class="item-nombre">${escapeHtml(usuario.nombre)}</div>
                    <div class="item-detalle">${escapeHtml(usuario.email)} • <span class="rol rol-pequeno">${escapeHtml(usuario.rol)}</span></div>
                </div>
                <div style="display: flex; gap: 8px;">
                    <button class="btn-salir" style="background: var(--primario); color: white; border: none; padding: 5px 10px;" onclick="editarUsuarioVisual('${escapeHtml(usuario.email)}')">Editar</button>
                    <button class="btn-salir btn-peligro" onclick="eliminarUsuario('${escapeHtml(usuario.email)}')">Eliminar</button>
                </div>
            `;
      listaUsuarios.appendChild(item);
    });

  } catch (error) {
    console.error("Error cargando usuarios:", error);
    listaUsuarios.innerHTML = `<div class="vacio"><p style="color: var(--peligro);">Error al cargar los usuarios. Revisa la consola.</p></div>`;
  }
}

async function eliminarUsuario(email) {
  if (!confirm(`¿Estás seguro de que deseas eliminar al usuario con correo ${email}?`)) {
    return;
  }

  try {
    await apiFetch("/usuario/eliminarUsuario", {
      method: "DELETE",
      body: JSON.stringify({ email })
    });

    cargarUsuarios();

  } catch (error) {
    console.error("Error al eliminar:", error);
    alert(`Error: ${error.message}`);
  }
}

function editarUsuarioVisual(email) {
  alert(`[Modo Visual] Aquí se abrirá el formulario para editar los datos del usuario: ${email}.\n(Disponible cuando se cree la ruta en el backend).`);
}

function buscarUsuarioVisual() {
    const inputBuscar = document.getElementById("inputBuscarUsuario");
    const email = inputBuscar.value.trim();
    
    if (!email) {
        alert("Por favor, ingresa un correo para buscar.");
        return;
    }

    alert(`[Simulación Buscar]\nAquí se filtrará la tabla para mostrar únicamente al usuario con el correo:\n${email}\n\n(Disponible cuando se ajuste la ruta en el backend).`);
    
    inputBuscar.value = "";
}

function abrirModalNuevoUsuario() {
  const nombre = prompt("Ingrese el nombre del nuevo usuario:");
  if (!nombre) return;
  const email = prompt("Ingrese el correo electrónico:");
  if (!email) return;
  const contrasenia = prompt("Ingrese la contraseña temporal:");
  if (!contrasenia) return;
  const rol = prompt("Ingrese el rol (admin / vendedor / comprador):", "comprador");
  if (!rol) return;

  alert(`[Simulación Admin]\nUsuario a crear:\n- Nombre: ${nombre}\n- Email: ${email}\n- Rol: ${rol}\n\nDisponible cuando se cree la ruta de creacion de usuarios por el admin en el backend`);
}

async function inicializarDashboard() {
    pintarChipSesion();
    
    try {
        const respuesta = await apiFetch("/usuario/usuarios");
        const usuarios = respuesta.usuarios;
        
        document.getElementById("conteoUsuarios").textContent = usuarios.length;
    } catch (error) {
        console.error("No se pudieron cargar los usuarios al iniciar:", error);
    }
}

// Ejecutar al cargar la página
inicializarDashboard();