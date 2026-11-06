
const API_URL = "http://localhost:3000/api";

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
