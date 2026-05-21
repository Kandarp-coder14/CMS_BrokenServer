import { Router, Request, Response } from 'express';
import path from 'path';
import fs from 'fs';

export const downloadRouter = Router();

const DOWNLOAD_DIR = path.resolve(__dirname, '..', 'downloads');
if (!fs.existsSync(DOWNLOAD_DIR)) fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });

downloadRouter.get('/', (req: Request, res: Response) => {
    const requested = req.query.file;
    if (typeof requested !== 'string' || !requested) {
        res.status(400).send('file query param required');
        return;
    }

    // path.resolve() collapses any "../" sequences. After resolving we
    // verify the final absolute path is still inside DOWNLOAD_DIR.
    // Without this check, "../../etc/passwd" would escape the folder.
    const full = path.resolve(DOWNLOAD_DIR, requested);
    if (!full.startsWith(DOWNLOAD_DIR + path.sep) && full !== DOWNLOAD_DIR) {
        res.status(403).send('Forbidden');
        return;
    }

    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
        res.status(404).send('Not found');
        return;
    }

    res.download(full);
});
