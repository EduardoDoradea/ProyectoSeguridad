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
      <div class="usuario-info-top">
        <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icono-user"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
        <span class="chip-sesion">
          <strong>${escapeHtml(sesion.nombre)}</strong>
          <span class="rol">${escapeHtml(sesion.rol.toUpperCase())}</span>
        </span>
      </div>
      <button class="btn-salir" onclick="cerrarSesion()">Salir</button>
    `;
  } else {
    window.location.href = "../login/login.html";
  }
}

function escapeHtml(texto) {
  return String(texto ?? "").replace(/[&<>"']/g, (c) => (
    { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
  ));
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
  } else if (idPanel === 'panel-facturas') {
    cargarFacturas();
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
    const resProd = await apiFetch("/producto/productosAdmin");
    document.getElementById("conteoProductos").textContent = resProd.productos.length;
  } catch (error) { console.error(error); }

  // Cargar contador de facturas
  try {
    const resFac = await apiFetch("/factura/mostrarFacturas");
    document.getElementById("conteoFacturas").textContent = resFac.facturas.length;
  } catch (error) { console.error(error); }
}

// Ejecutar al cargar la página solo si es admin
if (exigirRol("admin")) {
  inicializarDashboard();
}

// ==========================================
// LÓGICA DE USUARIOS
// ==========================================

async function eliminarUsuario(idUsuario, nuevoEstado, nombreCliente) {
  // Ajustamos el texto para que tenga sentido si es true o false
  const accionTexto = nuevoEstado ? "habilitar" : "deshabilitar";

  if (!confirm(`¿Estás seguro de que deseas ${accionTexto} el usuario "${nombreCliente}" en la tienda?`)) {
    return;
  }

  try {
    await apiFetch(`/usuario/deshabilitarUsuario/${idUsuario}`, {
      method: "PUT",
      body: JSON.stringify({ activo: nuevoEstado }) // Ahora sí enviará true o false
    });

    cargarUsuarios();

  } catch (error) {
    console.error("Error al cambiar estado del usuario:", error);
    alert(`Error: ${error.message}`);
  }
}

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

      const datosUsuarioStr = encodeURIComponent(JSON.stringify(usuario));
      const idUsuario = usuario.idUsuario || usuario.idusuario;

      // Lógica de toggle igual a la de los productos
      const esActivo = usuario.activo !== false;
      const textoBtnActivo = esActivo ? "Deshabilitar" : "Habilitar";
      const claseBtnActivo = esActivo ? "btn-salir btn-peligro" : "btn-salir btn-exito";
      const nombreEscapado = escapeHtml(usuario.nombre);

      item.innerHTML = `
        <div>
            <div class="item-nombre">${nombreEscapado} ${!esActivo ? '<span style="color: red; font-size:10px;">(Inactivo)</span>' : ''}</div>
            <div class="item-detalle">${escapeHtml(usuario.email || usuario.carnet)} <span class="rol rol-pequeno">${escapeHtml(usuario.rol)}</span></div>
        </div>
        <div class="item-acciones">
            <button type="button" class="btn-salir btn-editar-usu">Editar</button>
            <button type="button" class="${claseBtnActivo} btn-toggle-usu">${textoBtnActivo}</button>
        </div>
      `;

      item.querySelector(".btn-editar-usu").addEventListener("click", () => {
        editarUsuarioVisual(usuario);
      });
      item.querySelector(".btn-toggle-usu").addEventListener("click", () => {
        eliminarUsuario(idUsuario, !esActivo, usuario.nombre);
      });

      listaUsuarios.appendChild(item);
    });

  } catch (error) {
    console.error("Error cargando usuarios:", error);
    listaUsuarios.innerHTML = `<div class="vacio"><p style="color: var(--peligro);">Error al cargar los usuarios. Revisa la consola.</p></div>`;
  }
}

async function buscarUsuarioVisual() {
  const inputBuscar = document.getElementById("inputBuscarUsuario");
  if (!inputBuscar) return;
  const carnetBusqueda = inputBuscar.value.trim();

  if (!carnetBusqueda) {
    alert("Por favor, ingresa al menos un número para buscar.");
    return;
  }

  if (carnetBusqueda[0] !== '0') {
    alert("El carnet debe empezar obligatoriamente con el número 0.");
    return;
  }

  const listaUsuarios = document.getElementById("listaUsuarios");
  listaUsuarios.innerHTML = `<div class="vacio"><p>Buscando carnet "${escapeHtml(carnetBusqueda)}"...</p></div>`;

  try {
    const respuesta = await apiFetch("/usuario/buscarUsuario", {
      method: "POST",
      body: JSON.stringify({ email: carnetBusqueda })
    });

    let dataExtraida = respuesta.usuarioEmail || respuesta.usuario || respuesta.usuarios || respuesta;
    let usuarios = Array.isArray(dataExtraida) ? dataExtraida : [dataExtraida];

    if (!usuarios || usuarios.length === 0 || (!usuarios[0].email && !usuarios[0].carnet)) {
      listaUsuarios.innerHTML = `<div class="vacio"><p>No se encontraron usuarios con ese criterio.</p></div>`;
      return;
    }

    listaUsuarios.innerHTML = "";
    usuarios.forEach(usuario => {
      const item = document.createElement('div');
      item.className = 'item';

      const datosUsuarioStr = encodeURIComponent(JSON.stringify(usuario));
      const idUsuario = usuario.idUsuario || usuario.idusuario;

      const esActivo = usuario.activo !== false;
      const textoBtnActivo = esActivo ? "Deshabilitar" : "Habilitar";
      const claseBtnActivo = esActivo ? "btn-salir btn-peligro" : "btn-salir btn-exito";
      const nombreEscapado = escapeHtml(usuario.nombre);

      item.innerHTML = `
        <div>
            <div class="item-nombre">${nombreEscapado} ${!esActivo ? '<span style="color: red; font-size:10px;">(Inactivo)</span>' : ''}</div>
            <div class="item-detalle">${escapeHtml(usuario.email || usuario.carnet)} <span class="rol rol-pequeno">${escapeHtml(usuario.rol)}</span></div>
        </div>
        <div class="item-acciones">
            <button type="button" class="btn-salir btn-editar-usu">Editar</button>
            <button type="button" class="${claseBtnActivo} btn-toggle-usu">${textoBtnActivo}</button>
        </div>
      `;

      item.querySelector(".btn-editar-usu").addEventListener("click", () => {
        editarUsuarioVisual(usuario);
      });
      item.querySelector(".btn-toggle-usu").addEventListener("click", () => {
        eliminarUsuario(idUsuario, !esActivo, usuario.nombre);
      });

      listaUsuarios.appendChild(item);
    });

  } catch (error) {
    console.error("Error al buscar usuario:", error);
    listaUsuarios.innerHTML = `<div class="vacio"><p style="color: var(--peligro);">No se encontró el usuario o hubo un error en la búsqueda.</p></div>`;
  }
}
function abrirModalNuevoUsuario() {
  const iconoTachado = `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>`;

  // Resetear visualmente los campos de contraseña (ocultar texto y tachar icono)
  document.getElementById("passUsu").type = "password";
  document.getElementById("icono-ojo").innerHTML = iconoTachado;
  document.getElementById("confirmPassUsu").type = "password";
  document.getElementById("icono-ojo-confirm").innerHTML = iconoTachado;

  // Preparar y limpiar el formulario para un registro en blanco
  document.getElementById("tituloModalUsuario").textContent = "Nuevo usuario";
  document.getElementById("formUsuario").reset();
  document.getElementById("idUsuarioFijo").value = "";

  // Configurar requerimientos obligatorios y mostrar el modal
  document.getElementById("passUsu").required = true;
  document.getElementById("confirmPassUsu").required = true;
  document.getElementById("hintPass").textContent = "";
  document.getElementById("modalUsuario").classList.remove("oculto");
}

function editarUsuarioVisual(usuario) {
  const iconoTachado = `<path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path><line x1="1" y1="1" x2="23" y2="23"></line>`;

  // Resetear visualmente los campos de contraseña y limpiarlos por seguridad
  document.getElementById("passUsu").type = "password";
  document.getElementById("icono-ojo").innerHTML = iconoTachado;
  document.getElementById("confirmPassUsu").type = "password";
  document.getElementById("icono-ojo-confirm").innerHTML = iconoTachado;
  document.getElementById("passUsu").value = "";
  document.getElementById("confirmPassUsu").value = "";

  // Cargar los datos actuales del usuario en el formulario
  document.getElementById("tituloModalUsuario").textContent = "Editar usuario";
  document.getElementById("idUsuarioFijo").value = usuario.idUsuario || usuario.idusuario;
  document.getElementById("nombreUsu").value = usuario.nombre;
  document.getElementById("emailUsu").value = usuario.email;
  document.getElementById("telefonoUsu").value = usuario.telefono || "";
  document.getElementById("rolUsu").value = usuario.rol.toLowerCase();

  // Configurar requerimientos opcionales para edición y mostrar el modal
  document.getElementById("passUsu").required = false;
  document.getElementById("confirmPassUsu").required = false;
  document.getElementById("hintPass").textContent = "(Dejar en blanco para mantener la actual)";
  document.getElementById("modalUsuario").classList.remove("oculto");
}

function cerrarModalUsuario() {
  document.getElementById("modalUsuario").classList.add("oculto");
}

async function guardarUsuario(event) {
  event.preventDefault();

  const idUsuario = document.getElementById("idUsuarioFijo").value;
  const contrasenia = document.getElementById("passUsu").value;
  const confirmContrasenia = document.getElementById("confirmPassUsu").value;

  // Mínimo 8 caracteres
  if (contrasenia && contrasenia.length < 8) {
    alert("La contraseña debe tener al menos 8 caracteres.");
    return;
  }

  // Validar que las contraseñas coincidan
  if (contrasenia !== confirmContrasenia) {
    alert("Las contraseñas no coinciden. Por favor, verifícalas.");
    return;
  }

  const payload = {
    nombre: document.getElementById("nombreUsu").value.trim(),
    email: document.getElementById("emailUsu").value.trim(),
    telefono: document.getElementById("telefonoUsu").value.trim(),
    rol: document.getElementById("rolUsu").value
  };

  // Solo enviar la contraseña si el usuario escribió una nueva
  if (contrasenia) payload.contrasenia = contrasenia;

  try {
    if (idUsuario) {
      // Editar usuario existente
      await apiFetch(`/usuario/actualizarUsuario/${idUsuario}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });
      alert("Usuario actualizado exitosamente.");
    } else {
      // Crear nuevo usuario
      await apiFetch("/usuario/registroAdmin", {
        method: "POST",
        body: JSON.stringify(payload)
      });
      alert("Usuario creado exitosamente.");
    }

    cerrarModalUsuario();
    cargarUsuarios();

  } catch (error) {
    console.error("Error al guardar usuario:", error);
    alert(`Error al guardar: ${error.message || "Revisa la consola"}`);
  }
}

// ==========================================
// LÓGICA DE PRODUCTOS
// ==========================================

async function cargarProductos() {
  const listaProductos = document.getElementById("listaAdminProductos");
  const conteoProductos = document.getElementById("conteoProductos");

  listaProductos.innerHTML = `<div class="vacio"><p>Cargando inventario...</p></div>`;

  try {
    const respuesta = await apiFetch("/producto/productosAdmin");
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

      const id = prod.idProducto;
      const nombreEscapado = escapeHtml(prod.nombre);
      const imagenSrc = (prod.imagen.startsWith('http') || prod.imagen.startsWith('/uploads')) ? escapeHtml(prod.imagen) : `/uploads/${escapeHtml(prod.imagen)}`;

      const esActivo = prod.activo !== false;
      const textoBtnActivo = esActivo ? "Ocultar" : "Mostrar";
      const claseBtnActivo = esActivo ? "btn-salir btn-peligro" : "btn-salir btn-exito";

      item.innerHTML = `
        <div style="display: flex; align-items: center; gap: 15px;">
            <img src="${imagenSrc}" alt="img" style="width: 45px; height: 45px; object-fit: cover; border-radius: 6px; border: 1px solid var(--borde);">
            <div>
                <div class="item-nombre">${nombreEscapado} ${!esActivo ? '<span style="color: red; font-size:10px;">(Inactivo)</span>' : ''}</div>
                <div class="item-detalle" style="text-align: left;">Stock: ${escapeHtml(prod.stock)} • $${escapeHtml(prod.precio)}</div>
            </div>
        </div>
        <div style="display: flex; gap: 8px;">
            <button type="button" class="btn-salir btn-editar-prod" style="background: var(--primario); color: white; border: none; padding: 5px 10px;">Editar</button>
            <button type="button" class="${claseBtnActivo} btn-toggle-prod">${textoBtnActivo}</button>
        </div>
      `;

      item.querySelector(".btn-editar-prod").addEventListener("click", () => {
        editarProductoVisual(prod.idProducto, prod.nombre, prod.descripcion, prod.stock, prod.precio);
      });
      item.querySelector(".btn-toggle-prod").addEventListener("click", () => {
        toggleEstadoProducto(prod.idProducto, !esActivo, prod.nombre);
      });

      listaProductos.appendChild(item);
    });

  } catch (error) {
    console.error("Error cargando productos:", error);
    listaProductos.innerHTML = `<div class="vacio"><p style="color: var(--peligro);">Error al cargar los productos. Revisa la consola.</p></div>`;
  }
}

async function toggleEstadoProducto(idProducto, nuevoEstado, nombreProducto) {
  const accionTexto = nuevoEstado ? "mostrar" : "ocultar";

  if (!confirm(`¿Estás seguro de que deseas ${accionTexto} el producto "${nombreProducto}" en la tienda?`)) {
    return;
  }

  try {
    await apiFetch(`/producto/actualizarProductoActivo/${idProducto}`, {
      method: "PUT",
      body: JSON.stringify({ activo: nuevoEstado })
    });
    cargarProductos();
  } catch (error) {
    console.error("Error al cambiar estado:", error);
    alert(`Error: ${error.message}`);
  }
}

async function buscarProductoVisual() {
  const inputBuscar = document.getElementById("inputBuscarProducto");
  if (!inputBuscar) return;
  const nombre = inputBuscar.value.trim();

  if (!nombre) {
    alert("Por favor, ingresa el nombre de un producto para buscar.");
    return;
  }

  const listaProductos = document.getElementById("listaAdminProductos");
  listaProductos.innerHTML = `<div class="vacio"><p>Buscando producto...</p></div>`;

  try {
    const respuesta = await apiFetch("/producto/buscarProductoAdmin", {
      method: "POST",
      body: JSON.stringify({ nombre })
    });

    let dataExtraida = respuesta.productoNombre || respuesta.productos || respuesta;
    let productos = Array.isArray(dataExtraida) ? dataExtraida : [dataExtraida];

    if (!productos || productos.length === 0 || !productos[0].idProducto) {
      listaProductos.innerHTML = `<div class="vacio"><p>No se encontró ningún producto con ese nombre.</p></div>`;
      return;
    }

    listaProductos.innerHTML = "";
    productos.forEach(prod => {
      const item = document.createElement('div');
      item.className = 'item';

      const imagenSrc = (prod.imagen.startsWith('http') || prod.imagen.startsWith('/uploads')) ? escapeHtml(prod.imagen) : `/uploads/${escapeHtml(prod.imagen)}`;
      const nombreEscapado = escapeHtml(prod.nombre);

      const esActivo = prod.activo !== false;
      const textoBtnActivo = esActivo ? "Ocultar" : "Mostrar";
      const claseBtnActivo = esActivo ? "btn-salir btn-peligro" : "btn-salir btn-exito";

      item.innerHTML = `
        <div style="display: flex; align-items: center; gap: 15px;">
            <img src="${imagenSrc}" alt="img" style="width: 45px; height: 45px; object-fit: cover; border-radius: 6px; border: 1px solid var(--borde);">
            <div>
                <div class="item-nombre">${nombreEscapado} ${!esActivo ? '<span style="color: red; font-size:10px;">(Inactivo)</span>' : ''}</div>
                <div class="item-detalle" style="text-align: left;">Stock: ${escapeHtml(prod.stock)} • $${escapeHtml(prod.precio)}</div>
            </div>
        </div>
        <div style="display: flex; gap: 8px;">
            <button type="button" class="btn-salir btn-editar-prod" style="background: var(--primario); color: white; border: none; padding: 5px 10px;">Editar</button>
            <button type="button" class="${claseBtnActivo} btn-toggle-prod">${textoBtnActivo}</button>
        </div>
      `;

      item.querySelector(".btn-editar-prod").addEventListener("click", () => {
        editarProductoVisual(prod.idProducto, prod.nombre, prod.descripcion, prod.stock, prod.precio);
      });
      item.querySelector(".btn-toggle-prod").addEventListener("click", () => {
        toggleEstadoProducto(prod.idProducto, !esActivo, prod.nombre);
      });

      listaProductos.appendChild(item);
    });

  } catch (error) {
    console.error("Error al buscar producto:", error);
    listaProductos.innerHTML = `<div class="vacio"><p style="color: var(--peligro);">Error en la búsqueda de productos.</p></div>`;
  }
}

function abrirModalNuevoProducto() {
  // Preparar y limpiar el formulario
  document.getElementById("formProducto").reset();
  document.getElementById("idProductoFijo").value = "";

  // Ajustar títulos y obligar a subir imagen
  document.getElementById("tituloModalProducto").textContent = "Nuevo producto";
  document.getElementById("imagenProd").required = true;
  document.getElementById("hintImagen").textContent = "Obligatorio (PNG o JPG, máx. 2MB).";

  // Mostrar el modal
  document.getElementById("modalProducto").classList.remove("oculto");
}

function editarProductoVisual(idProducto, nombre, descripcion, stock, precio) {
  // Llenar el formulario con los datos actuales
  document.getElementById("idProductoFijo").value = idProducto;
  document.getElementById("nombreProd").value = nombre;
  document.getElementById("descProd").value = descripcion;
  document.getElementById("stockProd").value = stock;
  document.getElementById("precioProd").value = precio;

  // Ajustar títulos y hacer la imagen opcional (por si no quiere cambiarla)
  document.getElementById("tituloModalProducto").textContent = "Editar producto";
  document.getElementById("imagenProd").required = false;
  document.getElementById("hintImagen").textContent = "(Opcional) Subí una nueva imagen (máx. 2MB) solo si querés cambiar la actual.";
  // Mostrar el modal
  document.getElementById("modalProducto").classList.remove("oculto");
}

function cerrarModalProducto() {
  document.getElementById("modalProducto").classList.add("oculto");
}

async function guardarProducto(event) {
  event.preventDefault();

  const idProducto = document.getElementById("idProductoFijo").value;
  const imagenInput = document.getElementById("imagenProd");

  const formData = new FormData();
  formData.append("nombre", document.getElementById("nombreProd").value.trim());
  formData.append("descripcion", document.getElementById("descProd").value.trim());
  formData.append("stock", document.getElementById("stockProd").value);
  formData.append("precio", document.getElementById("precioProd").value);

  if (imagenInput.files.length > 0) {
    const archivo = imagenInput.files[0];

    if (archivo.size > 2 * 1024 * 1024) {
      alert("La imagen es demasiado pesada. El tamaño máximo permitido es 2MB.");
      return;
    }

    formData.append("imagenProducto", archivo);
  }

  const url = idProducto ? `/producto/actualizarProducto/${idProducto}` : `/producto/insertarProducto`;
  const method = idProducto ? "PUT" : "POST";

  try {
    const respuesta = await apiFetch(url, {
      method: method,
      body: formData
    });

    alert(respuesta.mensaje || "Producto guardado exitosamente.");
    cerrarModalProducto();
    cargarProductos();

  } catch (error) {
    console.error("Error al guardar producto:", error);
    alert(`Error al guardar: ${error.message}`);
  }
}

// ==========================================
// LÓGICA DE FACTURAS
// ==========================================

async function cargarFacturas() {
  const listaFacturas = document.getElementById("listaAdminFacturas");
  const conteoFacturas = document.getElementById("conteoFacturas");

  listaFacturas.innerHTML = `<div class="vacio"><p>Cargando facturas...</p></div>`;

  try {
    const respuesta = await apiFetch("/factura/mostrarFacturas");
    const facturas = respuesta.facturas || [];

    conteoFacturas.textContent = facturas.length;

    if (facturas.length === 0) {
      listaFacturas.innerHTML = `<div class="vacio"><p>No hay facturas registradas en el sistema.</p></div>`;
      return;
    }

    listaFacturas.innerHTML = "";
    facturas.forEach(fac => {
      const item = document.createElement('div');
      item.className = 'item';

      const datosFacturaStr = encodeURIComponent(JSON.stringify(fac));

      const esActiva = fac.emitida === true || fac.emitida === 1 || fac.emitida === "true";

      const claseEstado = esActiva ? "emitida" : "anulada";
      const textoEstado = esActiva ? "Emitida" : "Anulada";
      const etiquetaEstado = `<span class="etiqueta-estado ${claseEstado}">${textoEstado}</span>`;

      const textoBotonEstado = esActiva ? "Anular" : "Emitir";
      const claseBotonEstado = esActiva ? "btn-salir btn-peligro" : "btn-salir";

      item.innerHTML = `
        <div>
            <div class="item-nombre" style="display: flex; align-items: center; gap: 10px;">
              Factura #${escapeHtml(fac.idFactura)} ${etiquetaEstado}
            </div>
            <div class="item-detalle">Cliente: ${escapeHtml(fac.nombreCliente || "Cliente")} • Total: $${escapeHtml(fac.totalPagar)} • Pago: ${escapeHtml(fac.metodoPago || "N/D")}</div>
        </div>
        <div style="display: flex; gap: 8px; align-items: center;">
            <button type="button" class="btn-salir btn-ver-fac" style="background: var(--primario); color: white; border: none; padding: 5px 10px;">Ver detalles</button>
            <button type="button" class="${claseBotonEstado} btn-toggle-fac">${textoBotonEstado}</button>
        </div>
      `;

      item.querySelector(".btn-ver-fac").addEventListener("click", () => {
        abrirModalFactura(fac);
      });
      item.querySelector(".btn-toggle-fac").addEventListener("click", () => {
        toggleEstadoFactura(fac.idFactura, !esActiva);
      });

      listaFacturas.appendChild(item);
    });

  } catch (error) {
    console.error("Error al cargar facturas:", error);
    listaFacturas.innerHTML = `
      <div class="vacio">
        <p style="color: var(--peligro);">Error al cargar las facturas. Revisa la consola o tus permisos de administrador.</p>
      </div>
    `;
  }
}

async function buscarFacturaVisual() {
  const inputBuscar = document.getElementById("inputBuscarFactura");
  const id = inputBuscar.value.trim();

  if (!id || parseInt(id, 10) <= 0) {
    alert("Por favor, ingresa un ID de factura válido (número entero mayor a 0).");
    return;
  }

  const listaFacturas = document.getElementById("listaAdminFacturas");
  listaFacturas.innerHTML = `<div class="vacio"><p>Buscando factura #${escapeHtml(id)}...</p></div>`;

  try {
    const respuesta = await apiFetch(`/factura/${id}`);
    const data = respuesta.resultado;

    const fac = data.factura || data;

    listaFacturas.innerHTML = "";
    const item = document.createElement('div');
    item.className = 'item';

    const datosFacturaStr = encodeURIComponent(JSON.stringify(data));

    const esActiva = fac.emitida === true || fac.emitida === 1 || fac.emitida === "true";
    const claseEstado = esActiva ? "emitida" : "anulada";
    const textoEstado = esActiva ? "Emitida" : "Anulada";
    const etiquetaEstado = `<span class="etiqueta-estado ${claseEstado}">${textoEstado}</span>`;

    const textoBotonEstado = esActiva ? "Anular" : "Emitir";
    const claseBotonEstado = esActiva ? "btn-salir btn-peligro" : "btn-salir";

    item.innerHTML = `
        <div>
            <div class="item-nombre" style="display: flex; align-items: center; gap: 10px;">
              Factura #${escapeHtml(fac.idFactura)} ${etiquetaEstado}
            </div>
            <div class="item-detalle">Cliente: ${escapeHtml(fac.nombreCliente || "Cliente")} • Total: $${escapeHtml(fac.totalPagar)} • Pago: ${escapeHtml(fac.metodoPago || "N/D")}</div>
        </div>
        <div style="display: flex; gap: 8px; align-items: center;">
            <button type="button" class="btn-salir btn-ver-fac" style="background: var(--primario); color: white; border: none; padding: 5px 10px;">Ver detalles</button>
            <button type="button" class="${claseBotonEstado} btn-toggle-fac">${textoBotonEstado}</button>
        </div>
      `;

    item.querySelector(".btn-ver-fac").addEventListener("click", () => {
      abrirModalFactura(data);
    });
    item.querySelector(".btn-toggle-fac").addEventListener("click", () => {
      toggleEstadoFactura(fac.idFactura, !esActiva);
    });

    listaFacturas.appendChild(item);
    inputBuscar.value = "";

  } catch (error) {
    console.error("Error al buscar factura:", error);
    listaFacturas.innerHTML = `<div class="vacio"><p style="color: var(--peligro);">No se encontró la factura #${escapeHtml(id)} o no tienes permisos (Error 404/403).</p></div>`;
  }
}

// Funciones para manejar el Modal
function abrirModalFactura(data) {
  const fac = data.factura || data;
  const detalles = data.detalles || [];

  const cuerpo = document.getElementById("modalCuerpoFactura");

  let html = `
    <div style="margin-bottom: 15px; font-size: 14px; line-height: 1.5;">
      <p><strong>Cliente:</strong> ${escapeHtml(fac.nombreCliente)} (${escapeHtml(fac.emailCliente)})</p>
      <p><strong>Fecha de compra:</strong> ${new Date(fac.fecha).toLocaleString()}</p>
      <p><strong>Método de pago:</strong> ${escapeHtml(fac.metodoPago)}</p>
      <p><strong>Total pagado:</strong> <span style="color: var(--primario); font-weight: bold;">$${escapeHtml(fac.totalPagar)}</span></p>
    </div>

    <h3 style="font-size: 16px; margin-bottom: 8px; border-bottom: 1px solid var(--borde); padding-bottom: 4px;">Productos comprados</h3>
    
    <table class="tabla-detalles">
      <thead>
        <tr>
          <th>Producto</th>
          <th>Cant</th>
          <th>Subtotal</th>
        </tr>
      </thead>
      <tbody>
  `;

  if (detalles.length > 0) {
    detalles.forEach(d => {
      html += `
          <tr>
            <td>${escapeHtml(d.nombreProducto)}</td>
            <td>${escapeHtml(d.cantidadProducto)}</td>
            <td>$${escapeHtml(d.precioProducto)}</td>
          </tr>
        `;
    });
  } else {
    html += `<tr><td colspan="3">No hay detalles registrados para esta factura.</td></tr>`;
  }

  html += `</tbody></table>`;

  cuerpo.innerHTML = html;
  document.getElementById("modalFactura").classList.remove("oculto");
}
function cerrarModalFactura() {
  document.getElementById("modalFactura").classList.add("oculto");
}

// ==========================================
// TELÉFONO Y CONTRASEÑAS
// ==========================================

function formatearNumeroTelefono(input) {
  // Eliminar cualquier carácter que no sea número
  let numeros = input.value.replace(/\D/g, "");

  // Limitar a un máximo de 8 dígitos reales
  if (numeros.length > 8) {
    numeros = numeros.substring(0, 8);
  }

  // Insertar el guion automáticamente si hay más de 4 números
  if (numeros.length > 4) {
    input.value = numeros.substring(0, 4) + "-" + numeros.substring(4);
  } else {
    input.value = numeros;
  }
}

function togglePasswordModal() {
  const inputPass = document.getElementById("passUsu");
  const iconoOjo = document.getElementById("icono-ojo");

  if (inputPass.type === "password") {
    // Cambiar a texto visible y colocar icono ojo abierto
    inputPass.type = "text";
    iconoOjo.innerHTML = `
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    `;
  } else {
    // Ocultar y colcar icono ojo tachado
    inputPass.type = "password";
    iconoOjo.innerHTML = `
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
      <line x1="1" y1="1" x2="23" y2="23"></line>
    `;
  }
}

function toggleConfirmPasswordModal() {
  const inputPass = document.getElementById("confirmPassUsu");
  const iconoOjo = document.getElementById("icono-ojo-confirm");

  if (inputPass.type === "password") {
    // Cambiar a texto visible y colocar icono ojo abierto
    inputPass.type = "text";
    iconoOjo.innerHTML = `
      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
      <circle cx="12" cy="12" r="3"></circle>
    `;
  } else {
    // Ocultar y colcar icono ojo tachado
    inputPass.type = "password";
    iconoOjo.innerHTML = `
      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
      <line x1="1" y1="1" x2="23" y2="23"></line>
    `;
  }
}

async function toggleEstadoFactura(idFactura, nuevoEstado) {
  const accionTexto = nuevoEstado ? "emitir" : "anular";
  if (!confirm(`¿Estás seguro de que deseas ${accionTexto} la factura #${idFactura}?`)) return;

  try {
    await apiFetch(`/factura/actualizarEstadoFactura/${idFactura}`, {
      method: "PUT",
      body: JSON.stringify({ emitida: nuevoEstado })
    });
    cargarFacturas();
  } catch (error) {
    console.error("Error al cambiar estado:", error);
    alert(`Error: ${error.message}`);
  }
}

// ==========================================
// MENÚ RESPONSIVO Y VALIDACIONES
// ==========================================

document.addEventListener("DOMContentLoaded", () => {
  const btnHamburguesa = document.getElementById("btnHamburguesa");
  const navMenu = document.getElementById("navMenu");
  const navSesion = document.getElementById("chipSesion");

  if (btnHamburguesa) {
    btnHamburguesa.addEventListener("click", () => {
      if (navMenu) navMenu.classList.toggle("mostrar-menu");
      if (navSesion) navSesion.classList.toggle("mostrar-menu");
    });
  }

  // --- Búsqueda flexible por carnet (máx 8 dígitos, debe empezar con 0) ---
  const inputBuscarUsuario = document.getElementById("inputBuscarUsuario");
  if (inputBuscarUsuario) {
    inputBuscarUsuario.addEventListener("input", function (e) {
      let valor = this.value.replace(/\D/g, "").substring(0, 8);

      // Si escribe algo, el primer dígito será '0'
      if (valor.length > 0 && valor[0] !== '0') {
        valor = '0' + valor.substring(1);
      }

      this.value = valor;
    });
  }

  // --- Búsqueda de facturas: Solo números enteros mayores a 0 ---
  const inputBuscarFactura = document.getElementById("inputBuscarFactura");
  if (inputBuscarFactura) {
    inputBuscarFactura.addEventListener("keypress", (e) => {
      // Bloquea el signo menos, letras científicas, puntos y comas decimales
      if (e.key === "-" || e.key === "e" || e.key === "." || e.key === ",") e.preventDefault();
    });
    inputBuscarFactura.addEventListener("input", (e) => {
      // Elimina cualquier carácter que no sea número
      e.target.value = e.target.value.replace(/[^0-9]/g, '');
      // Evita que escriban ceros al inicio
      e.target.value = e.target.value.replace(/^0+/, '');
    });
  }

  // --- Validaciones de inputs numéricos (Stock) ---
  const stockProd = document.getElementById("stockProd");
  const precioProd = document.getElementById("precioProd");

  // Stock: Solo números enteros, mayor a 0, sin negativos, sin puntos ni comas.
  if (stockProd) {
    stockProd.addEventListener("keypress", (e) => {
      if (e.key === "-" || e.key === "e" || e.key === "." || e.key === ",") e.preventDefault();
    });
    stockProd.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/[^0-9]/g, '');
      e.target.value = e.target.value.replace(/^0+/, '');
    });
  }

  // Precio: Positivos y máximo 2 decimales
  if (precioProd) {
    precioProd.addEventListener("keypress", (e) => {
      if (e.key === "-" || e.key === "e") e.preventDefault();
    });
    precioProd.addEventListener("input", (e) => {
      if (e.target.value < 0) e.target.value = "";

      let valor = e.target.value;
      if (valor.includes('.')) {
        let partes = valor.split('.');
        if (partes[1].length > 2) {
          e.target.value = partes[0] + '.' + partes[1].slice(0, 2);
        }
      }
    });
  }
});