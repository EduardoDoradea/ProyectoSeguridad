import bcrypt from 'bcrypt';

export const hashPassword = async (contrasenia) => {
    return await bcrypt.hash(String(contrasenia), 6);
}

export const comparePassword = async (contraseniaIngresada, hashGuardado) => {
    return await bcrypt.compare(String(contraseniaIngresada), hashGuardado);
}
