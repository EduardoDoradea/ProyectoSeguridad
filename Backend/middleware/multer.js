import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const RUTA_UPLOADS = path.join(__dirname, '../uploads');

const EXTENSIONES_PERMITIDAS = new Set(['.png', '.jpg', '.jpeg', '.webp']);
const MIME_A_EXT = {
    'image/png': '.png',
    'image/jpeg': '.jpg',
    'image/webp': '.webp'
};

const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, RUTA_UPLOADS);
    },
    filename: (req, file, cb) => {
        // Ignorar la extensión cruda del cliente y asignar extensión segura según lista blanca
        const extSegura = MIME_A_EXT[file.mimetype] || '.jpg';
        cb(null, `${req.user.idUsuario}-${Date.now()}-${crypto.randomUUID()}${extSegura}`);
    }
});

const filtroArchivos = (req, file, cb) => {
    const extOriginal = path.extname(file.originalname || '').toLowerCase();
    const mimeValido = Object.prototype.hasOwnProperty.call(MIME_A_EXT, file.mimetype);
    const extValida = EXTENSIONES_PERMITIDAS.has(extOriginal);

    if (mimeValido && extValida) {
        cb(null, true);
    } else {
        cb(new Error('FORMATO_IMAGEN_INVALIDO'), false);
    }
};

export const upload = multer({
    storage: storage,
    fileFilter: filtroArchivos,
    limits: {
        fileSize: 2 * 1024 * 1024, // Límite de 2MB
        files: 1
    }
});

// Verifica la firma binaria real (magic bytes) de PNG, JPEG o WEBP para impedir archivos HTML/SVG/scripts renombrados
const esImagenValidaPorFirma = async (rutaArchivo) => {
    let fh;
    try {
        fh = await fs.promises.open(rutaArchivo, 'r');
        const buffer = Buffer.alloc(12);
        const { bytesRead } = await fh.read(buffer, 0, 12, 0);
        if (bytesRead < 4) return false;

        const esPng =
            bytesRead >= 8 &&
            buffer[0] === 0x89 &&
            buffer[1] === 0x50 &&
            buffer[2] === 0x4E &&
            buffer[3] === 0x47 &&
            buffer[4] === 0x0D &&
            buffer[5] === 0x0A &&
            buffer[6] === 0x1A &&
            buffer[7] === 0x0A;

        const esJpeg =
            buffer[0] === 0xFF &&
            buffer[1] === 0xD8 &&
            buffer[2] === 0xFF;

        const esWebp =
            bytesRead === 12 &&
            buffer.toString('ascii', 0, 4) === 'RIFF' &&
            buffer.toString('ascii', 8, 12) === 'WEBP';

        return esPng || esJpeg || esWebp;
    } catch {
        return false;
    } finally {
        if (fh) await fh.close();
    }
};

export const eliminarArchivoSubido = async (archivo) => {
    if (archivo?.path) {
        try {
            await fs.promises.unlink(archivo.path);
        } catch {
            // Ignorar si ya fue eliminado
        }
    }
};

export const validarContenidoImagen = async (req, res, next) => {
    if (!req.file) return next();

    const firmaValida = await esImagenValidaPorFirma(req.file.path);
    if (!firmaValida) {
        await eliminarArchivoSubido(req.file);
        return res.status(400).json({ error: "El archivo subido no es una imagen PNG o JPG válida." });
    }

    next();
};
