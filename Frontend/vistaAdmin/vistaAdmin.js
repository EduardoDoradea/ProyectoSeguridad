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
  } else if (idPanel === 'panel-productos') {
    cargarProductos();
  }
}

// ==========================================
// INICIALIZACIÓN DEL DASHBOARD
// ==========================================

async function inicializarDashboard() {
  pintarChipSesion();

  // Cargar contador de usuarios
  try {
    const resUsu = await apiFetch("/usuario/usuarios");
    document.getElementById("conteoUsuarios").textContent = resUsu.usuarios.length;
  } catch (error) { console.error(error); }

  // Cargar contador de productos
  try {
    const resProd = await apiFetch("/producto/productos");
    document.getElementById("conteoProductos").textContent = resProd.productos.length;
  } catch (error) { console.error(error); }
}

// Ejecutar al cargar la página
inicializarDashboard();

// ==========================================
// LÓGICA DE USUARIOS
// ==========================================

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

// Opciones visuales para botones pendientes del backend

function buscarUsuarioVisual() {
  const inputBuscar = document.getElementById("inputBuscarUsuario");
  const email = inputBuscar.value.trim();
  if (!email) {
    alert("Por favor, ingresa un correo para buscar.");
    return;
  }
  alert(`[Modo Visual] Aquí se filtrará la tabla para mostrar únicamente al usuario con el correo: ${email}.\n(Disponible cuando se ajuste la ruta en el backend).`);
  inputBuscar.value = "";
}

function editarUsuarioVisual(email) {
  alert(`[Modo Visual] Aquí se abrirá el formulario para editar los datos del usuario: ${email}.\n(Disponible cuando se cree la ruta en el backend).`);
}

function abrirModalNuevoUsuario() {
  alert(`[Modo Visual] Aquí se abrirá el formulario para crear un nuevo usuario con un rol específico.\n(Disponible cuando se cree la ruta en el backend).`);
}

// ==========================================
// LÓGICA DE PRODUCTOS
// ==========================================

async function cargarProductos() {
  const listaProductos = document.getElementById("listaAdminProductos");
  const conteoProductos = document.getElementById("conteoProductos");

  listaProductos.innerHTML = `<div class="vacio"><p>Cargando inventario...</p></div>`;

  try {
    const respuesta = await apiFetch("/producto/productos");
    const productos = respuesta.productos;

    conteoProductos.textContent = productos.length;

    if (productos.length === 0) {
      listaProductos.innerHTML = `<div class="vacio"><p>No hay productos publicados en la tienda.</p></div>`;
      return;
    }

    listaProductos.innerHTML = "";
    productos.forEach(prod => {
      const item = document.createElement('div');
      item.className = 'item';

      const id = prod.idProducto

      item.innerHTML = `
                <div style="display: flex; align-items: center; gap: 15px;">
                    <img src="${escapeHtml(prod.imagen)}" alt="img" style="width: 45px; height: 45px; object-fit: cover; border-radius: 6px; border: 1px solid var(--borde);">
                    <div>
                        <div class="item-nombre">${escapeHtml(prod.nombre)}</div>
                        <div class="item-detalle" style="text-align: left;">Stock: ${escapeHtml(prod.stock)} • $${escapeHtml(prod.precio)}</div>
                    </div>
                </div>
                <div style="display: flex; gap: 8px;">
                    <button class="btn-salir" style="background: var(--primario); color: white; border: none; padding: 5px 10px;" onclick="editarProductoVisual('${id}')">Editar</button>
                    <button class="btn-salir btn-peligro" onclick="eliminarProducto('${id}')">Eliminar</button>
                </div>
            `;
      listaProductos.appendChild(item);
    });

  } catch (error) {
    console.error("Error cargando productos:", error);
    listaProductos.innerHTML = `<div class="vacio"><p style="color: var(--peligro);">Error al cargar los productos. Revisa la consola.</p></div>`;
  }
}

async function eliminarProducto(idProducto) {
  if (!confirm(`¿Estás seguro de que deseas eliminar el producto #${idProducto}?`)) {
    return;
  }

  try {
    await apiFetch(`/producto/eliminarProducto/${idProducto}`, {
      method: "DELETE"
    });

    cargarProductos();

  } catch (error) {
    console.error("Error al eliminar:", error);
    alert(`Error: ${error.message}`);
  }
}

// Opciones visuales para botones pendientes del backend

function buscarProductoVisual() {
  const inputBuscar = document.getElementById("inputBuscarProducto");
  const query = inputBuscar.value.trim();
  if (!query) {
    alert("Por favor, ingresa un producto para buscar.");
    return;
  }
  alert(`[Modo Visual] Aquí se buscará y mostrará el producto: ${query}.\n(Disponible cuando se cree la ruta en el backend).`);
  inputBuscar.value = "";
}

function editarProductoVisual(idProducto) {
  alert(`[Modo Visual] Aquí se abrirá el formulario para editar el producto con ID: ${idProducto}.\n(Disponible cuando se cree la ruta en el backend).`);
}

function abrirModalNuevoProducto() {
  alert(`[Modo Visual] Aquí se abrirá el formulario para registrar un nuevo producto en el inventario.\n(Disponible cuando se cree la ruta en el backend).`);
}