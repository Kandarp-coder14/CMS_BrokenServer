// FakeDisk - simulates a small disk so we can reproduce ENOSPC without
// actually filling the real disk. Stores files in a sandbox folder
// and throws the same NodeJS.ErrnoException ('ENOSPC') a real disk would.

import fs from 'fs';
import path from 'path';

export class FakeDisk {
    readonly root: string;
    readonly capacityBytes: number;

    constructor(root: string, capacityBytes: number) {
        this.root = path.resolve(root);
        this.capacityBytes = capacityBytes;
        if (!fs.existsSync(this.root)) {
            fs.mkdirSync(this.root, { recursive: true });
        }
    }

    usedBytes(): number {
        let total = 0;
        const walk = (dir: string): void => {
            for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
                const p = path.join(dir, entry.name);
                if (entry.isDirectory()) walk(p);
                else total += fs.statSync(p).size;
            }
        };
        walk(this.root);
        return total;
    }

    write(filename: string, data: Buffer): void {
        const incoming = data.byteLength;
        if (this.usedBytes() + incoming > this.capacityBytes) {
            const err: NodeJS.ErrnoException = new Error(
                `ENOSPC: no space left on device, write '${filename}'`
            );
            err.code = 'ENOSPC';
            err.errno = -28;
            err.syscall = 'write';
            throw err;
        }
        fs.writeFileSync(path.join(this.root, filename), data);
    }

    delete(filename: string): boolean {
        const p = path.join(this.root, filename);
        if (!fs.existsSync(p)) return false;
        fs.unlinkSync(p);
        return true;
    }

    list(): { name: string; sizeBytes: number; mtime: Date }[] {
        return fs.readdirSync(this.root).map(name => {
            const s = fs.statSync(path.join(this.root, name));
            return { name, sizeBytes: s.size, mtime: s.mtime };
        });
    }
}

export const DISK_ROOT = path.join(__dirname, 'fake-disk');
export const DISK_CAPACITY = 1 * 1024 * 1024;  // 1 MB
