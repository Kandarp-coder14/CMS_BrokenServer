// Demo with both a vulnerable and safe upload endpoint.
// Run:  npm run sec:upload:demo

import express, { Request, Response } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const UPLOAD_DIR = path.join(__dirname, 'uploaded');
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const app = express();

// -------------------- vulnerable --------------------
// keeps the original filename, no filter, no size cap
const badStorage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => cb(null, file.originalname)
});
const badUpload = multer({ storage: badStorage });

app.post('/upload-vuln', badUpload.single('file'), (req: Request, res: Response) => {
    const f = (req as Request & { file?: Express.Multer.File }).file;
    if (!f) {
        res.status(400).send('no file');
        return;
    }
    res.send(`uploaded as: ${f.filename}  (${f.size} bytes)`);
});

// -------------------- safe --------------------
const ALLOWED_MIME = ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
const ALLOWED_EXT = ['.jpg', '.jpeg', '.png', '.gif', '.pdf'];

const goodStorage = multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
    filename: (_req, file, cb) => {
        const ext = path.extname(file.originalname).toLowerCase();
        cb(null, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext}`);
    }
});

const goodUpload = multer({
    storage: goodStorage,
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

app.post('/upload-safe', (req: Request, res: Response) => {
    goodUpload.single('file')(req, res, (err) => {
        if (err) {
            res.status(400).send('rejected: ' + err.message);
            return;
        }
        const f = (req as Request & { file?: Express.Multer.File }).file;
        if (!f) {
            res.status(400).send('no file');
            return;
        }
        res.send(`uploaded as: ${f.filename}  (${f.size} bytes)`);
    });
});

const PORT = 4005;
app.listen(PORT, () => {
    console.log(`upload demo on http://localhost:${PORT}`);
    console.log(`  POST /upload-vuln  (accepts anything)`);
    console.log(`  POST /upload-safe  (only images/pdf, renames file)`);
    console.log('');
    console.log(`try:  curl -F "file=@src/security/03-file-upload/evil.html" http://localhost:${PORT}/upload-vuln`);
    console.log(`try:  curl -F "file=@src/security/03-file-upload/evil.html" http://localhost:${PORT}/upload-safe`);
    console.log('');
    console.log(`files land in: ${UPLOAD_DIR}`);
});
