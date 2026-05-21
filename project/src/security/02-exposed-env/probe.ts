// Probes a target URL for common exposed-secret paths.
// Run:  npm run sec:env:probe
//       npm run sec:env:probe -- http://localhost:4003
//
// Only run against systems you own or have permission to test.

import http from 'http';
import https from 'https';
import { URL } from 'url';

const target = process.argv[2] ?? 'http://localhost:4003';

const paths = [
    '/.env',
    '/.env.local',
    '/.env.production',
    '/config.env',
    '/.git/config',
    '/.git/HEAD',
    '/backup.zip',
    '/dump.sql',
    '/.htaccess',
    '/.DS_Store'
];

function probe(url: string): Promise<number> {
    return new Promise((resolve) => {
        const u = new URL(url);
        const lib = u.protocol === 'https:' ? https : http;
        const req = lib.request({
            method: 'HEAD',
            hostname: u.hostname,
            port: u.port || (u.protocol === 'https:' ? 443 : 80),
            path: u.pathname,
            timeout: 3000
        }, (res) => {
            resolve(res.statusCode ?? 0);
            res.resume();
        });
        req.on('error', () => resolve(-1));
        req.on('timeout', () => { req.destroy(); resolve(-1); });
        req.end();
    });
}

async function main(): Promise<void> {
    console.log(`probing ${target} ...`);
    console.log('');
    for (const p of paths) {
        const code = await probe(target + p);
        if (code === 200) {
            console.log(`  [LEAK]  ${p.padEnd(25)} -> ${code}`);
        } else if (code === -1) {
            console.log(`  [err ]  ${p.padEnd(25)} -> connection failed`);
        } else {
            console.log(`  [ ok ]  ${p.padEnd(25)} -> ${code}`);
        }
    }
}

main();
