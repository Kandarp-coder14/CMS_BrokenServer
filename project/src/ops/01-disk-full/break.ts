// Fills the fake disk until writes start throwing ENOSPC.
// This is what "reality" looks like when the uploads folder fills up.

import { FakeDisk, DISK_ROOT, DISK_CAPACITY } from './fakeDisk';

const disk = new FakeDisk(DISK_ROOT, DISK_CAPACITY);

console.log(`fake disk at: ${disk.root}`);
console.log(`capacity:     ${(disk.capacityBytes / 1024).toFixed(0)} KB`);
console.log(`used before:  ${(disk.usedBytes() / 1024).toFixed(1)} KB`);
console.log('');

// write 100KB chunks until something blows up
const chunk = Buffer.alloc(100 * 1024, 'A');
let written = 0;

try {
    for (let i = 1; i <= 20; i++) {
        const name = `upload-${Date.now()}-${i}.bin`;
        disk.write(name, chunk);
        written++;
        console.log(`  wrote ${name} (${(disk.usedBytes() / 1024).toFixed(1)} KB used)`);
    }
} catch (e) {
    const err = e as NodeJS.ErrnoException;
    console.log('');
    console.log(`[!] write failed after ${written} files`);
    console.log(`[!] error code: ${err.code}`);
    console.log(`[!] message:    ${err.message}`);
    console.log('');
    console.log(`now run:  npm run ops:disk:detect`);
}
