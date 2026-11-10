import multer from 'multer';
import path from 'path';

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/'); 
    },
    filename: (req, file, cb) => {
        const ext = path.extname(file.originalname);
        // Genera un nombre único: id_del_usuario + timestamp + extensión
        cb(null, `${req.user.idUsuario}-${Date.now()}${ext}`);
    }
});

const filtroArchivos = (req, file, cb) => {
    if (file.mimetype === 'image/png' || file.mimetype === 'image/jpeg') {
        cb(null, true);
    } else {
        cb(new Error('Formato no válido. Solo se permiten archivos PNG y JPG.'), false);
    }
};

export const upload = multer({
    storage: storage,
    fileFilter: filtroArchivos,
    limits: { fileSize: 2 * 1024 * 1024 } // Límite de 2MB
});