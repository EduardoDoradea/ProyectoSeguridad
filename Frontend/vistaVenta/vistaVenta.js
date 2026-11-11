
/* ============================================================
   Aternos — vista venta (vendedor)
   ============================================================ */

const form = document.getElementById("formPublicar");
const mensaje = document.getElementById("mensaje");
const avisoAcceso = document.getElementById("avisoAcceso");
const lista = document.getElementById("misProductos");
const vacioMis = document.getElementById("vacioMis");

/* ---------- Sesión ---------- */

const CLAVE_SESION = "aternos_sesion";

function obtenerSesion() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_SESION));
  } catch {
    return null;
  }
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
    ? `<div class="usuario-info-top">
         <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icono-user"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
         <span class="chip-sesion">
           <strong>${escapeHtml(sesion.nombre)}</strong>
           <span class="rol">${escapeHtml(sesion.rol.toUpperCase())}</span>
         </span>
       </div>
       <button class="btn-salir" onclick="cerrarSesion()">Salir</button>`
    : `<a class="nav-link" href="../login/login.html">Iniciar sesión</a>`;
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

  // --- Validaciones de inputs numéricos ---
  const inputStock = document.getElementById("stock");
  const inputPrecio = document.getElementById("precio");

  // Stock: Solo números enteros, mayor a 0, sin negativos, sin puntos ni comas.
  if (inputStock) {
    inputStock.addEventListener("keypress", (e) => {
      if (e.key === "-" || e.key === "e" || e.key === "." || e.key === ",") e.preventDefault();
    });
    inputStock.addEventListener("input", (e) => {
      e.target.value = e.target.value.replace(/[^0-9]/g, '');
      e.target.value = e.target.value.replace(/^0+/, '');
    });
  }

  // Precio: Positivos y máximo 2 decimales.
  if (inputPrecio) {
    inputPrecio.addEventListener("keypress", (e) => {
      if (e.key === "-" || e.key === "e") e.preventDefault();
    });
    inputPrecio.addEventListener("input", (e) => {
      if (e.target.value < 0) e.target.value = "";

      // Control de los 2 decimales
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

/* ---------- Guardia de sesión ---------- */

function verificarAcceso() {
  const sesion = obtenerSesion();

  if (!sesion) {
    avisoAcceso.textContent =
      "No tenés sesión iniciada. Iniciá sesión para publicar productos.";
    avisoAcceso.classList.remove("oculto");

  } else if (sesion.rol !== "vendedor") {
    avisoAcceso.textContent =
      `Entraste con rol "${sesion.rol}". Esta vista corresponde al rol vendedor.`;
    avisoAcceso.classList.remove("oculto");
  }
}

/* ---------- Publicar producto en el backend ---------- */

form.addEventListener("submit", async (e) => {
  e.preventDefault();

  const sesion = obtenerSesion();

  if (!sesion || !sesion.token) {
    mostrar(
      "Iniciá sesión nuevamente. No se encontró el token de acceso.",
      "error"
    );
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
    mostrar(
      "Completá todos los campos y seleccioná una imagen.",
      "error"
    );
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

    mostrar(
      respuesta.mensaje || "Producto publicado exitosamente.",
      "exito"
    );

    await pintarMisProductos();

  } catch (error) {
    console.error("Error al publicar:", error);

    mostrar(
      error.message || "No se pudo publicar el producto.",
      "error"
    );
  }
});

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
            <span class="item-nombre">
              ${escapeHtml(p.nombre)}
            </span>

            <span class="item-detalle">
              Stock: ${escapeHtml(p.stock)} ·
              $${Number(p.precio).toFixed(2)}
            </span>
          </div>
        </div>
      `;

      lista.appendChild(item);
    });

  } catch (error) {
    console.error("Error al cargar mis productos:", error);

    mostrar(
      "No se pudieron cargar tus productos.",
      "error"
    );
  }
}

/* ---------- Mensajes ---------- */

function mostrar(texto, tipo) {
  mensaje.textContent = texto;

  mensaje.className =
    `mensaje ${tipo === "error" ? "mensaje-error" : "mensaje-info"}`;
}

/* ---------- Evitar inyección de HTML ---------- */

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
