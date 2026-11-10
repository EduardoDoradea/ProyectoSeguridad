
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
                <span class="chip-sesion">
                    <strong>${escapeHtml(sesion.nombre)}</strong>
                    <span class="rol">
                        ${escapeHtml(sesion.rol.toUpperCase())}
                    </span>
                </span>
                <button class="btn-salir" onclick="cerrarSesion()">
                    Salir
                </button>
            `;
        }

        const rol = sesion.rol?.toLowerCase();

        if (rol === "comprador" || rol === "cliente") {
            if (btnCarrito) {
                btnCarrito.style.display = "inline-block";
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

// Mostrar las compras registradas del usuario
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

                    <span class="compra-etiqueta">
                        Registrada
                    </span>
                </div>

                <div class="compra-detalles">
                    <div>
                        <span>Método de pago</span>
                        <strong>
                            ${escapeHtml(compra.metodoPago)}
                        </strong>
                    </div>

                    <div>
                        <span>Total pagado</span>
                        <strong class="compra-total">
                            $${Number(compra.totalPagar).toFixed(2)}
                        </strong>
                    </div>
                </div>
            `;

            listaCompras.appendChild(tarjeta);
        });

    } catch (error) {
        console.error("Error al cargar compras:", error);

        cargando.style.display = "none";
        errorCompras.style.display = "block";
        textoError.textContent = error.message;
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
