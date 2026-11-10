
const API_URL = "http://localhost:3000/api";
    const PANEL_POR_ROL = {
        vendedor: "../vistaVenta/vistaVenta.html",
        admin: "../vistaAdmin/vistaAdmin.html",
        cliente: "../vistaCliente/vistaCliente.html",
};

async function apiFetch(ruta, opciones = {}) {
    // Recuperar la sesión del usuario
    const sesion = JSON.parse(
        localStorage.getItem("aternos_sesion") || "null"
    );

    // Configurar encabezados
    const headers = {
        ...opciones.headers
    };

    // Agregar token si existe una sesión
    if (sesion?.token) {
        headers.Authorization = `Bearer ${sesion.token}`;
    }

    // No establecer Content-Type para FormData
    if (!(opciones.body instanceof FormData) && opciones.body !== undefined) {
        headers["Content-Type"] = "application/json";
    }

    // Enviar petición al backend
    const respuesta = await fetch(`${API_URL}${ruta}`, {
        ...opciones,
        headers
    });

    // Procesar respuesta
    const datos = await respuesta.json();

    if (!respuesta.ok) {
        throw new Error(
            datos.error || datos.message || "Error en la solicitud"
        );
    }


    return datos;
}

// Deja pasar solo al rol indicado; a los demás los manda a su propia pantalla.
function exigirRol(rolPermitido) {
    const sesion = JSON.parse(localStorage.getItem("aternos_sesion") || "null");

    if (!sesion || !sesion.token) {
        window.location.replace("../login/login.html");
        return false;
    }

    const rolesEquivalentes = {
        comprador: "cliente",
        cliente: "cliente",
        vendedor: "vendedor",
        admin: "admin"
    };

    const rolActual = rolesEquivalentes[sesion.rol?.toLowerCase()];
    const rolEsperado = rolesEquivalentes[rolPermitido.toLowerCase()];

    if (rolActual !== rolEsperado) {
        window.location.replace(
            PANEL_POR_ROL[rolActual] || "../index/index.html"
        );
        return false;
    }

    return true;
}