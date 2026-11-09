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


/* ---------- Publicar producto en el backend ---------- */
form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const sesion = obtenerSesion();

  if (!sesion || !sesion.token) {
    mostrar("Iniciá sesión nuevamente. No se encontró el token de acceso.", "error");
    return;
  }

  if (sesion.rol !== "vendedor") {
    mostrar("Solo un vendedor puede publicar productos.", "error");
    return;
  }

  const nombre = document.getElementById("nombre").value.trim();
  const descripcion = document.getElementById("descripcion").value.trim();
  const stock = document.getElementById("stock").value;
  const precio = document.getElementById("precio").value;
  const imagen = document.getElementById("imagen").files[0];

  if (!nombre || !descripcion || !imagen) {
    mostrar("Completá todos los campos y seleccioná una imagen.", "error");
    return;
  }

  const formulario = new FormData();
  formulario.append("nombre", nombre);
  formulario.append("descripcion", descripcion);
  formulario.append("stock", stock);
  formulario.append("precio", precio);
  formulario.append("imagenProducto", imagen);

  try {
    const respuesta = await apiFetch("/producto/insertarProducto", {
      method: "POST",
      body: formulario
    });

    form.reset();
    document.getElementById("stock").value = 10;
    document.getElementById("precio").value = "99.99";

    mostrar(respuesta.mensaje || "Producto publicado exitosamente.", "exito");
    await pintarMisProductos();

  } catch (error) {
    console.error("Error al publicar:", error);
    mostrar(error.message || "No se pudo publicar el producto.", "error");
  }
});


/* ---------- Listado propio ---------- */

/* ---------- Listado propio desde PostgreSQL ---------- */

async function pintarMisProductos() {
  lista.innerHTML = "";
  vacioMis.classList.add("oculto");

  try {
    const respuesta = await apiFetch("/producto/productosVendedor");

    const productos = respuesta.productos || [];

    vacioMis.classList.toggle("oculto", productos.length > 0);

    productos.forEach((p) => {
      const item = document.createElement("li");
      item.className = "item";

   item.innerHTML = `
  <div class="item-info">
    <img
      class="producto-miniatura"
      src="${escapeHtml(p.imagen || "")}"
      alt="${escapeHtml(p.nombre)}"
      onerror="this.style.display='none'"
    />

    <div class="item-texto">
      <span class="item-nombre">${escapeHtml(p.nombre)}</span>
      <span class="item-detalle">
        Stock: ${escapeHtml(p.stock)} ·
        $${Number(p.precio).toFixed(2)}
      </span>
    </div>
  </div>

  <div class="acciones">
    <button
      type="button"
      class="btn-mini peligrozo"
      aria-label="Eliminar ${escapeHtml(p.nombre)}">
      Eliminar
    </button>
  </div>
`;

      item.querySelector("button").addEventListener("click", async () => {
        const confirmar = confirm(
          `¿Seguro que deseas eliminar "${p.nombre}"?`
        );

        if (!confirmar) return;

        try {
          await apiFetch(
            `/producto/eliminarProducto/${p.idProducto}`,
            { method: "DELETE" }
          );

          mostrar("Producto eliminado exitosamente.", "exito");

          await pintarMisProductos();

        } catch (error) {
          console.error("Error al eliminar producto:", error);
          mostrar(error.message, "error");
        }
      });

      lista.appendChild(item);
    });

  } catch (error) {
    console.error("Error al cargar mis productos:", error);
    mostrar("No se pudieron cargar tus productos.", "error");
  }
}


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

const sesion = obtenerSesion();

if (sesion && sesion.token && sesion.rol === "vendedor") {
  pintarMisProductos();
}
