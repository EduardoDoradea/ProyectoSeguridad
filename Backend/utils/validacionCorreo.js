export const validarFormatoUCA = (email) => {
    if (!email) return { valido: false, mensaje: "El correo es obligatorio." };

    const partes = email.split('@');
    
    if (partes.length !== 2 || partes[1] !== 'uca.edu.sv') {
        return { valido: false, mensaje: "El dominio del correo debe ser exactamente @uca.edu.sv" };
    }

    const carnet = partes[0];

    if (!/^\d{8}$/.test(carnet)) {
        return { valido: false, mensaje: "El carnet debe contener exactamente 8 dígitos numéricos." };
    }

    if (carnet[0] !== '0') {
        return { valido: false, mensaje: "El carnet debe iniciar obligatoriamente con el número '0'." };
    }

    const anio = parseInt(carnet.slice(-2), 10);
    if (anio > 26) {
        return { valido: false, mensaje: `Los últimos dos dígitos (${anio}) no pueden ser mayores a 26.` };
    }

    return { valido: true };
};