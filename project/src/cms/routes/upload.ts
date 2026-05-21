

import { Router, Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

export const uploadRouter = Router();

const UPLOAD_DIR = path.resolve(__dirname, '..', 'uploads');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.gif', '.pdf'];

const storage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
     
        const ext = path.extname(file.originalname).toLowerCase();
        const safe = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`;
        cb(null, safe);
    }
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        if (!ALLOWED_MIME.includes(file.mimetype) || !ALLOWED_EXT.includes(ext)) {
            cb(new Error('File type not allowed'));
            return;
        }
        cb(null, true);
    }
});

uploadRouter.get('/', (req: Request, res: Response) => {
    if (!req.session.user) {
        res.redirect('/login');
        return;
    }
    res.render('upload', { message: null });
});

uploadRouter.post('/', (req: Request, res: Response) => {
    if (!req.session.user) {
        res.redirect('/login');
        return;
    }
    upload.single('file')(req, res, (err) => {
        if (err) {
            res.render('upload', { message: 'Upload failed: ' + err.message });
            return;
        }
        const file = (req as Request & { file?: Express.Multer.File }).file;
        res.render('upload', { message: 'Uploaded: ' + (file?.filename ?? 'unknown') });
    });
});
