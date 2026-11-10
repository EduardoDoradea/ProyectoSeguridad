import jwt from "jsonwebtoken";

export const verificarToken = (req, res, next) => {
    // 1. Buscamos el header "Authorization"
    const authHeader = req.headers.authorization;
    if (!authHeader) return res.status(401).json({ message: "Acceso denegado. No hay token." });

    // 2. Separamos la palabra "Bearer" del token real
    const token = authHeader.split(" ")[1];
    if (!token) return res.status(401).json({ message: "Formato de token inválido." });

    // 3. Verificamos con el secreto seguro del .env
    jwt.verify(token, process.env.JWT_SECRET, (err, decoded) => {
        if (err) return res.status(403).json({ message: "Token inválido o expirado." });
        
        req.user = decoded; 
        next();
    });
};