// Two download endpoints - one vulnerable, one safe.
// Run:  npm run sec:traversal:demo

import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';

const DOWNLOAD_DIR = path.resolve(__dirname, 'files');
if (!fs.existsSync(DOWNLOAD_DIR)) fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });

const reportPath = path.join(DOWNLOAD_DIR, 'report.txt');
if (!fs.existsSync(reportPath)) {
    fs.writeFileSync(reportPath, 'Sample report - safe to download.\n');
}

const app = express();

// -------------------- vulnerable --------------------
app.get('/download-vuln', (req: Request, res: Response) => {
    const file = req.query.file;
    if (typeof file !== 'string' || !file) {
        res.status(400).send('file param required');
        return;
    }

    // BAD: just concatenate. "../../package.json" works.
    const full = DOWNLOAD_DIR + path.sep + file;

    fs.readFile(full, (err, data) => {
        if (err) {
            res.status(404).send('not found');
            return;
        }
        res.type(path.extname(full) || 'application/octet-stream');
        res.send(data);
    });
});

// -------------------- safe --------------------
app.get('/download-safe', (req: Request, res: Response) => {
    const file = req.query.file;
    if (typeof file !== 'string' || !file) {
        res.status(400).send('file param required');
        return;
    }

    // path.resolve collapses "..", then we verify it's still inside DOWNLOAD_DIR.
    const full = path.resolve(DOWNLOAD_DIR, file);
    if (!full.startsWith(DOWNLOAD_DIR + path.sep) && full !== DOWNLOAD_DIR) {
        res.status(403).send('Forbidden');
        return;
    }

    if (!fs.existsSync(full) || !fs.statSync(full).isFile()) {
        res.status(404).send('not found');
        return;
    }

    res.download(full);
});

const PORT = 4006;
app.listen(PORT, () => {
    console.log(`traversal demo on http://localhost:${PORT}`);
    console.log(`base dir: ${DOWNLOAD_DIR}`);
    console.log('');
    console.log('try these:');
    console.log(`  curl -i "http://localhost:${PORT}/download-vuln?file=report.txt"`);
    console.log(`  curl -i "http://localhost:${PORT}/download-vuln?file=../../../../package.json"`);
    console.log(`  curl -i "http://localhost:${PORT}/download-safe?file=../../../../package.json"`);
});
