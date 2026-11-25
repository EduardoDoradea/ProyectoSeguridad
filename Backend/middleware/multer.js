import multer from 'multer';
import path from 'path';

const EXTENSIONES_PERMITIDAS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MIMES_PERMITIDOS = new Set(['image/jpeg', 'image/png', 'image/webp']);

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${req.user.idUsuario}-${Date.now()}${ext}`);
    }
});

const filtroArchivos = (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (EXTENSIONES_PERMITIDAS.has(ext) && MIMES_PERMITIDOS.has(file.mimetype)) {
        return cb(null, true);
    }
    cb(new Error('Formato no válido. Solo se permiten imágenes JPG, PNG o WEBP.'), false);
};

export const upload = multer({
    storage,
    fileFilter: filtroArchivos,
    limits: { fileSize: 2 * 1024 * 1024 } // Límite de 2MB
});