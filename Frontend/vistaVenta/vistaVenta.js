
/* ============================================================
   Aternos — Vista venta (vendedor)
   Sesión + publicación de productos + listado propio
   ============================================================ */

/* ---------- Elementos del DOM ---------- */

const form = document.getElementById("formPublicar");
const mensaje = document.getElementById("mensaje");
const avisoAcceso = document.getElementById("avisoAcceso");
const lista = document.getElementById("misProductos");
const vacioMis = document.getElementById("vacioMis");

const CLAVE_SESION = "aternos_sesion";

/* ---------- Sesión ---------- */

function obtenerSesion() {
    try {
        return JSON.parse(localStorage.getItem(CLAVE_SESION) || "null");
    } catch {
        return null;
    }
}

function obtenerRol(sesion) {
    return String(sesion?.rol || "").trim().toLowerCase();
}

function cerrarSesion() {
    localStorage.removeItem(CLAVE_SESION);
    window.location.href = "../index/index.html";
}

/* ---------- Seguridad HTML ---------- */

function escapeHtml(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, (c) => (
        { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]
    ));
}

/* ---------- Mensajes ---------- */

function mostrar(texto, tipo = "info") {
    if (!mensaje) return;

    mensaje.textContent = texto;

    mensaje.className = `mensaje ${tipo === "error" ? "mensaje-error" : "mensaje-info"
        }`;
}

/* ---------- Información de sesión ---------- */

function pintarChipSesion() {
    const contenedor = document.getElementById("chipSesion");

    if (!contenedor) return;

    const sesion = obtenerSesion();

    if (sesion && sesion.token) {
        contenedor.innerHTML = `
            <div class="usuario-info-top">
                <svg xmlns="http://www.w3.org/2000/svg"
                    width="18" height="18"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    class="icono-user">
                    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                    <circle cx="12" cy="7" r="4"></circle>
                </svg>

                <span class="chip-sesion">
                    <strong>${escapeHtml(sesion.nombre)}</strong>
                    <span class="rol">
                        ${escapeHtml(String(sesion.rol || "").toUpperCase())}
                    </span>
                </span>
            </div>

            <button class="btn-salir" onclick="cerrarSesion()">
                Salir
            </button>
        `;
    } else {
        contenedor.innerHTML = `
            <a class="nav-link" href="../login/login.html">
                Iniciar sesión
            </a>
        `;
    }
}

/* ---------- Menú responsivo ---------- */

function configurarMenu() {
    const btnHamburguesa = document.getElementById("btnHamburguesa");
    const navMenu = document.getElementById("navMenu");
    const navSesion = document.getElementById("chipSesion");

    if (!btnHamburguesa) return;

    btnHamburguesa.addEventListener("click", () => {
        if (navMenu) {
            navMenu.classList.toggle("mostrar-menu");
        }

        if (navSesion) {
            navSesion.classList.toggle("mostrar-menu");
        }
    });
}

/* ---------- Validaciones de campos ---------- */

function configurarValidaciones() {
    const inputStock = document.getElementById("stock");
    const inputPrecio = document.getElementById("precio");

    // Stock: únicamente números enteros positivos.
    if (inputStock) {
        inputStock.addEventListener("keydown", (e) => {
            if (["-", "e", "E", ".", ","].includes(e.key)) {
                e.preventDefault();
            }
        });

        inputStock.addEventListener("input", () => {
            inputStock.value = inputStock.value.replace(/[^0-9]/g, "");
            inputStock.value = inputStock.value.replace(/^0+/, "");
        });
    }

    // Precio: máximo dos decimales y sin valores negativos.
    if (inputPrecio) {
        inputPrecio.addEventListener("keydown", (e) => {
            if (["-", "e", "E", "+"].includes(e.key)) {
                e.preventDefault();
            }
        });

        inputPrecio.addEventListener("input", () => {
            let valor = inputPrecio.value.replace(/[^0-9.]/g, "");

            const partes = valor.split(".");

            if (partes.length > 2) {
                valor = partes[0] + "." + partes.slice(1).join("");
            }

            const partesFinales = valor.split(".");

            if (partesFinales[1]?.length > 2) {
                valor =
                    partesFinales[0] + "." +
                    partesFinales[1].slice(0, 2);
            }

            inputPrecio.value = valor;
        });
    }
}

/* ---------- Guardia de sesión ---------- */

function verificarAcceso() {
    const sesion = obtenerSesion();

    if (!sesion || !sesion.token) {
        if (avisoAcceso) {
            avisoAcceso.textContent =
                "No tenés sesión iniciada. Iniciá sesión para publicar productos.";

            avisoAcceso.classList.remove("oculto");
        }

        if (form) form.style.display = "none";

        return false;
    }

    if (obtenerRol(sesion) !== "vendedor") {
        if (avisoAcceso) {
            avisoAcceso.textContent =
                `Entraste con rol "${sesion.rol}". Esta vista corresponde al rol vendedor.`;

            avisoAcceso.classList.remove("oculto");
        }

        if (form) form.style.display = "none";

        return false;
    }

    if (avisoAcceso) {
        avisoAcceso.classList.add("oculto");
    }

    if (form) form.style.display = "";

    return true;
}

/* ---------- Publicar producto ---------- */

async function publicarProducto(e) {
    e.preventDefault();

    const sesion = obtenerSesion();

    if (!sesion || !sesion.token) {
        mostrar(
            "Iniciá sesión nuevamente. No se encontró el token de acceso.",
            "error"
        );
        return;
    }

    if (obtenerRol(sesion) !== "vendedor") {
        mostrar("Solo un vendedor puede publicar productos.", "error");
        return;
    }

    const inputNombre = document.getElementById("nombre");
    const inputDescripcion = document.getElementById("descripcion");
    const inputStock = document.getElementById("stock");
    const inputPrecio = document.getElementById("precio");
    const inputImagen = document.getElementById("imagen");

    const nombre = inputNombre?.value.trim() || "";
    const descripcion = inputDescripcion?.value.trim() || "";
    const stock = Number(inputStock?.value);
    const precio = Number(inputPrecio?.value);
    const imagen = inputImagen?.files?.[0];

    // Validaciones.
    if (!nombre || !descripcion || !imagen) {
        mostrar(
            "Completá todos los campos y seleccioná una imagen.",
            "error"
        );
        return;
    }

    if (!Number.isInteger(stock) || stock <= 0) {
        mostrar("El stock debe ser un número entero mayor que cero.", "error");
        return;
    }

    if (!Number.isFinite(precio) || precio <= 0) {
        mostrar("El precio debe ser mayor que cero.", "error");
        return;
    }

    if (!["image/jpeg", "image/png"].includes(imagen.type)) {
        mostrar("La imagen debe estar en formato JPG o PNG.", "error");
        return;
    }

    const formulario = new FormData();

    formulario.append("nombre", nombre);
    formulario.append("descripcion", descripcion);
    formulario.append("stock", String(stock));
    formulario.append("precio", String(precio));
    formulario.append("imagenProducto", imagen);

    const botonEnviar = form.querySelector('[type="submit"]');

    if (botonEnviar) {
        botonEnviar.disabled = true;
        botonEnviar.textContent = "Publicando...";
    }

    try {
        const respuesta = await apiFetch("/producto/insertarProducto", {
            method: "POST",
            body: formulario
        });

        form.reset();

        if (inputStock) inputStock.value = 10;
        if (inputPrecio) inputPrecio.value = "99.99";

        mostrar(
            respuesta.mensaje || "Producto publicado exitosamente.",
            "info"
        );

        await pintarMisProductos();

    } catch (error) {
        console.error("Error al publicar producto:", error);

        mostrar(
            error.message || "No se pudo publicar el producto.",
            "error"
        );

    } finally {
        if (botonEnviar) {
            botonEnviar.disabled = false;
            botonEnviar.textContent = "Publicar producto";
        }
    }
}

/* ---------- Listado de productos del vendedor ---------- */

async function pintarMisProductos() {
    if (!lista || !vacioMis) return;

    lista.innerHTML = "";
    vacioMis.classList.add("oculto");

    try {
        const respuesta = await apiFetch("/producto/productosVendedor");

        const productos = respuesta.productos || [];

        vacioMis.classList.toggle("oculto", productos.length > 0);

        productos.forEach((producto) => {
            const item = document.createElement("li");

            item.className = "item";

            item.innerHTML = `
                <div class="item-info">
                    <img
                        class="producto-miniatura"
                        src="${escapeHtml(producto.imagen || "")}"
                        alt="${escapeHtml(producto.nombre)}"
                    />

                    <div class="item-texto">
                        <span class="item-nombre">
                            ${escapeHtml(producto.nombre)}
                        </span>

                        <span class="item-detalle">
                            Stock: ${escapeHtml(producto.stock)} ·
                            $${Number(producto.precio).toFixed(2)}
                        </span>
                    </div>
                </div>
            `;

            const imagen = item.querySelector("img");

            if (imagen) {
                imagen.addEventListener("error", () => {
                    imagen.style.display = "none";
                });
            }

            lista.appendChild(item);
        });

    } catch (error) {
        console.error("Error al cargar mis productos:", error);

        mostrar(
            error.message || "No se pudieron cargar tus productos.",
            "error"
        );
    }
}

/* ---------- Arranque ---------- */

function iniciar() {
    configurarMenu();
    configurarValidaciones();

    pintarChipSesion();

    const tieneAcceso = verificarAcceso();

    if (!tieneAcceso) return;

    if (form) {
        form.addEventListener("submit", publicarProducto);
    }

    pintarMisProductos();
}

if (exigirRol("vendedor")) {
    iniciar();
}