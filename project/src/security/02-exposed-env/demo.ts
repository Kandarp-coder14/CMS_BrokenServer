// Two tiny servers: one leaks .env, the other blocks it.
// Run:  npm run sec:env:demo

import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';

// make sure a fake .env exists so the demo has something to leak
const FOLDER = path.join(__dirname, 'served');
if (!fs.existsSync(FOLDER)) fs.mkdirSync(FOLDER, { recursive: true });

const envPath = path.join(FOLDER, '.env');
if (!fs.existsSync(envPath)) {
    fs.writeFileSync(envPath,
        'DB_HOST=db.prod.internal\n' +
        'DB_USER=cms\n' +
        'DB_PASSWORD=Pr0d!Sup3rSecret\n' +
        'SESSION_SECRET=very-secret-do-not-share\n' +
        'AWS_ACCESS_KEY_ID=AKIAFAKEDEMOKEY12345\n' +
        'AWS_SECRET_ACCESS_KEY=demo-secret-key-do-not-use\n'
    );
}
const indexPath = path.join(FOLDER, 'index.html');
if (!fs.existsSync(indexPath)) {
    fs.writeFileSync(indexPath, '<h1>welcome</h1><p>nothing to see here.</p>');
}

// -------------------- vulnerable: serves dotfiles --------------------
const bad = express();
bad.use(express.static(FOLDER, { dotfiles: 'allow' }));

bad.listen(4003, () => {
    console.log('vulnerable server on http://localhost:4003');
    console.log('  try:  curl -i http://localhost:4003/.env');
});

// -------------------- safe: blocks dotfiles --------------------
const good = express();

// reject any request whose path contains a dotfile segment.
good.use((req: Request, res: Response, next: NextFunction) => {
    const isDot = req.path.split('/').some(seg => seg.startsWith('.'));
    if (isDot) {
        res.status(404).send('Not Found');
        return;
    }
    next();
});

good.use(express.static(FOLDER, { dotfiles: 'deny' }));

good.listen(4004, () => {
    console.log('safe server      on http://localhost:4004');
    console.log('  try:  curl -i http://localhost:4004/.env       # 404');
    console.log('  try:  curl -i http://localhost:4004/index.html # 200');
});
