
/* ============================================================
   Aternos — vista cliente
   Sesión + historial de compras
   ============================================================ */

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

function escapeHtml(texto) {
    const div = document.createElement("div");
    div.textContent = String(texto ?? "");
    return div.innerHTML;
}

function pintarChipSesion() {
    const contenedor = document.getElementById("chipSesion");
    const btnCarrito = document.getElementById("navBtnCarrito");
    const sesion = obtenerSesion();

    if (sesion) {
        if (contenedor) {
            contenedor.innerHTML = `
                <div class="usuario-info-top">
                    <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icono-user"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    <span class="chip-sesion">
                        <strong>${escapeHtml(sesion.nombre)}</strong>
                        <span class="rol">
                            ${escapeHtml(sesion.rol.toUpperCase())}
                        </span>
                    </span>
                </div>
                <button class="btn-salir" onclick="cerrarSesion()">
                    Salir
                </button>
            `;
        }

        const rol = sesion.rol?.toLowerCase();

        if (rol === "comprador" || rol === "cliente") {
            if (btnCarrito) {
                btnCarrito.style.display = "inline-flex";
            }
        }
    } else {
        if (contenedor) {
            contenedor.innerHTML = `
                <a class="nav-link" href="../login/login.html">
                    Iniciar sesión
                </a>
            `;
        }
    }
}

// ==========================================
// MENÚ RESPONSIVO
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
});

/// Mostrar las compras registradas del usuario
async function cargarMisCompras() {
    const cargando = document.getElementById("cargandoCompras");
    const sinCompras = document.getElementById("sinCompras");
    const listaCompras = document.getElementById("listaCompras");
    const errorCompras = document.getElementById("errorCompras");
    const textoError = document.getElementById("textoErrorCompras");

    try {
        const respuesta = await apiFetch("/factura/mis-compras");
        const compras = respuesta.compras || [];

        cargando.style.display = "none";

        if (compras.length === 0) {
            sinCompras.style.display = "block";
            return;
        }

        sinCompras.style.display = "none";
        listaCompras.innerHTML = "";

        compras.forEach((compra) => {
            const fecha = new Date(compra.fecha);

            const fechaFormateada = fecha.toLocaleDateString("es-SV", {
                day: "2-digit",
                month: "2-digit",
                year: "numeric"
            });

            const tarjeta = document.createElement("div");
            tarjeta.className = "compra-card";

            tarjeta.innerHTML = `
                <div class="compra-info">
                    <div>
                        <span class="compra-numero">
                            Factura #${escapeHtml(compra.idFactura)}
                        </span>
                        <p class="compra-fecha">
                            ${escapeHtml(fechaFormateada)}
                        </p>
                    </div>

                    <span class="compra-etiqueta">Registrada</span>
                </div>

                <div class="compra-detalles">
                    <div>
                        <span>Método de pago</span>
                        <strong>${escapeHtml(compra.metodoPago)}</strong>
                    </div>

                    <div>
                        <span>Total pagado</span>
                        <strong class="compra-total">
                            $${Number(compra.totalPagar).toFixed(2)}
                        </strong>
                    </div>
                </div>

                <div class="compra-acciones">
                    <button
                        type="button"
                        class="btn-ver-detalles"
                        data-id-factura="${escapeHtml(compra.idFactura)}"
                    >
                        Ver detalles
                    </button>
                </div>

                <div
                    class="detalle-factura"
                    id="detalle-${escapeHtml(compra.idFactura)}"
                    style="display: none;"
                ></div>
            `;

            listaCompras.appendChild(tarjeta);
        });

        // Eventos para consultar los detalles de cada factura
        listaCompras.querySelectorAll(".btn-ver-detalles").forEach((boton) => {
            boton.addEventListener("click", () => {
                const idFactura = boton.dataset.idFactura;
                mostrarDetallesFactura(idFactura, boton);
            });
        });

    } catch (error) {
        console.error("Error al cargar compras:", error);

        cargando.style.display = "none";
        errorCompras.style.display = "block";
        textoError.textContent = error.message;
    }
}

// Consultar y mostrar los detalles de una factura
async function mostrarDetallesFactura(idFactura, boton) {
    const contenedor = document.getElementById(`detalle-${idFactura}`);

    // Si ya está abierto, simplemente lo cerramos
    if (contenedor.style.display === "block") {
        contenedor.style.display = "none";
        boton.textContent = "Ver detalles";
        return;
    }

    // Si ya tiene contenido, no volvemos a consultar el backend
    if (contenedor.dataset.cargado === "true") {
        contenedor.style.display = "block";
        boton.textContent = "Ocultar detalles";
        return;
    }

    boton.disabled = true;
    boton.textContent = "Cargando...";

    try {
        const respuesta = await apiFetch(`/factura/${encodeURIComponent(idFactura)}`);
        const resultado = respuesta.resultado;

        if (!resultado || !Array.isArray(resultado.detalles)) {
            throw new Error("La respuesta del servidor no contiene los detalles de la factura.");
        }

        const detalles = resultado.detalles;

        if (detalles.length === 0) {
            contenedor.innerHTML = "<p>Esta factura no tiene productos registrados.</p>";
        } else {
            contenedor.innerHTML = `
                <h3>Productos comprados</h3>

                <div class="tabla-detalles">
                    ${detalles.map((detalle) => {
                        const cantidad = Number(detalle.cantidadProducto);
                        const precio = Number(detalle.precioProducto);
                        const subtotal = cantidad * precio;

                        return `
                            <div class="detalle-producto">
                                <div>
                                    <strong>${escapeHtml(detalle.nombreProducto)}</strong>
                                    <p>
                                        ${cantidad} × $${precio.toFixed(2)}
                                    </p>
                                </div>

                                <strong>$${subtotal.toFixed(2)}</strong>
                            </div>
                        `;
                    }).join("")}
                </div>
            `;
        }

        contenedor.dataset.cargado = "true";
        contenedor.style.display = "block";
        boton.textContent = "Ocultar detalles";

    } catch (error) {
        console.error("Error al consultar detalles:", error);

        contenedor.innerHTML = `
            <p class="error-detalles">
                No se pudieron cargar los detalles: ${escapeHtml(error.message)}
            </p>
        `;

        contenedor.style.display = "block";
        boton.textContent = "Reintentar";
    } finally {
        boton.disabled = false;
    }
}

function iniciar() {
    const sesion = obtenerSesion();
    const saludo = document.getElementById("saludo");

    if (saludo) {
        saludo.textContent = sesion
            ? `¡Hola, ${sesion.nombre}!`
            : "Mi cuenta";
    }

    pintarChipSesion();
    cargarMisCompras();
}

if (exigirRol("cliente")) {
    iniciar();
}
