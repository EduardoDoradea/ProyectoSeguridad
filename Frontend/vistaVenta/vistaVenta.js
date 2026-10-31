/* ============================================================
   Aternos — vista venta (vendedor)
   ------------------------------------------------------------
   <MODO SIMULADO> Los productos publicados se guardan en
   localStorage ("aternos_productos"), la MISMA clave que lee
   ../index/index.js: por eso aparecen al instante en la tienda.
   Además escuchamos el evento "storage" para que la tienda
   abierta en otra pestaña se refresque sola.

   TODO (backend): al conectarlo, reemplazar las partes SIMULACIÓN:
   - POST /api/productos con { nombre, descripcion, stock, precio, imagen }.
     El backend lo asigna al vendedor logueado (productoDao.js).
   - Borrar el uso de localStorage y el aviso de modo simulado.
   ============================================================ */

const form = document.getElementById("formPublicar");
const mensaje = document.getElementById("mensaje");
const avisoAcceso = document.getElementById("avisoAcceso");
const lista = document.getElementById("misProductos");
const vacioMis = document.getElementById("vacioMis");

/* ---------- Sesión (SIMULADA, localStorage) ---------- */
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

/* ---------- Guardia de sesión ---------- */
function verificarAcceso() {
  const sesion = obtenerSesion();

  if (!sesion) {
    avisoAcceso.textContent = "No tenés sesión iniciada. El modo simulado deja publicar igual, pero con backend acá te mandaríamos a iniciar sesión.";
    avisoAcceso.classList.remove("oculto");
  } else if (sesion.rol !== "vendedor") {
    avisoAcceso.textContent = `Entraste con rol "${sesion.rol}". Con backend, esta vista solo mostraría esta pantalla al rol "vendedor".`;
    avisoAcceso.classList.remove("oculto");
  }
}

/* ---------- Publicar ---------- */
form.addEventListener("submit", (e) => {
  e.preventDefault();

  const producto = {
    // SIMULACIÓN: id y vendedor salen del navegador;
    // con backend el id lo genera la BD y el vendedor viene de la sesión.
    id: Date.now(),
    vendedor: obtenerSesion()?.nombre ?? "vendedor (sin sesión)",
    nombre: document.getElementById("nombre").value.trim(),
    descripcion: document.getElementById("descripcion").value.trim(),
    stock: parseInt(document.getElementById("stock").value, 10) || 0,
    precio: parseFloat(document.getElementById("precio").value) || 0,
    imagen: document.getElementById("imagen").value.trim(),
  };

  if (!producto.nombre || !producto.descripcion) {
    mostrar("Falta completar el nombre o la descripción.", "error");
    return;
  }

  const productos = leerProductos();
  productos.push(producto);
  localStorage.setItem("aternos_productos", JSON.stringify(productos));

  // TODO (backend): fetch POST /api/productos con el producto.

  form.reset();
  document.getElementById("stock").value = 10;
  document.getElementById("precio").value = "99.99";
  mostrar(`«${producto.nombre}» publicado. Ya se ve en la tienda.`, "exito");
  pintarMisProductos();
});

/* ---------- Listado propio ---------- */
function leerProductos() {
  try {
    return JSON.parse(localStorage.getItem("aternos_productos")) ?? [];
  } catch {
    return [];
  }
}

function pintarMisProductos() {
  lista.innerHTML = "";

  const productos = leerProductos();
  vacioMis.classList.toggle("oculto", productos.length > 0);

  productos.forEach((p) => {
    const item = document.createElement("li");
    item.className = "item";
    item.innerHTML = `
      <div class="item-info">
        <span class="item-nombre">${escapeHtml(p.nombre)}</span>
        <span class="item-detalle">Stock: ${escapeHtml(p.stock)} · $${Number(p.precio).toFixed(2)} · por ${escapeHtml(p.vendedor)}</span>
      </div>
      <div class="acciones">
        <button type="button" class="btn-mini peligrozo" aria-label="Eliminar ${escapeHtml(p.nombre)}">Eliminar</button>
      </div>`;

    item.querySelector("button").addEventListener("click", () => {
      // SIMULACIÓN (y estructuralmente igual que un DELETE):
      const resto = leerProductos().filter((q) => q.id !== p.id);
      localStorage.setItem("aternos_productos", JSON.stringify(resto));
      pintarMisProductos();
      // TODO (backend): fetch DELETE /api/productos/:id
    });

    lista.appendChild(item);
  });
}

/* ---------- Sincronización entre pestañas (comunicación en vivo) ---------- */
window.addEventListener("storage", (e) => {
  if (e.key === "aternos_productos") pintarMisProductos();
});

/* ---------- Mensajes ---------- */
function mostrar(texto, tipo) {
  mensaje.textContent = texto;
  mensaje.className = `mensaje ${tipo === "error" ? "mensaje-error" : "mensaje-info"}`;
}

function escapeHtml(texto) {
  const div = document.createElement("div");
  div.textContent = String(texto ?? "");
  return div.innerHTML;
}

/* ---------- Arranque ---------- */
verificarAcceso();
pintarChipSesion();
pintarMisProductos();
