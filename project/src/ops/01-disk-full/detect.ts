// Detection script - shows what an admin would see when investigating
// the ENOSPC error. Mimics `df -h` and `du -sh`.

import { FakeDisk, DISK_ROOT, DISK_CAPACITY } from './fakeDisk';

const disk = new FakeDisk(DISK_ROOT, DISK_CAPACITY);
const used = disk.usedBytes();
const total = disk.capacityBytes;
const pct = (used / total) * 100;

function bar(percent: number, width = 30): string {
    const filled = Math.round((percent / 100) * width);
    return '[' + '#'.repeat(filled) + '.'.repeat(width - filled) + ']';
}

function fmt(bytes: number): string {
    if (bytes >= 1024 * 1024) return (bytes / 1024 / 1024).toFixed(1) + 'M';
    return (bytes / 1024).toFixed(1) + 'K';
}

console.log('$ df -h /opt/cms');
console.log('Filesystem      Size  Used Avail Use% Mounted on');
console.log(
    `/dev/fake1      ${fmt(total).padStart(4)} ${fmt(used).padStart(5)} ${fmt(total - used).padStart(5)} ${pct.toFixed(0).padStart(3)}% ${disk.root}`
);
console.log('');
console.log(`disk usage ${bar(pct)} ${pct.toFixed(1)}%`);
console.log('');

// the next "upload" the app would try is 100KB. if there isn't room
// for that, treat the disk as effectively full - same logic a monitoring
// check would use ("can we still write a typical request worth of data?").
const NEXT_WRITE = 100 * 1024;
const headroom = total - used;

if (headroom < NEXT_WRITE) {
    console.log(`[!] DISK IS FULL - only ${(headroom / 1024).toFixed(1)} KB free, next write needs ${(NEXT_WRITE / 1024).toFixed(0)} KB. writes will fail with ENOSPC.`);
} else if (pct >= 85) {
    console.log('[warn] disk over 85% - clean up soon');
} else {
    console.log('disk usage looks ok');
}

console.log('');
console.log('$ du -sh ./* | sort -h');
const files = disk.list().sort((a, b) => b.sizeBytes - a.sizeBytes);
for (const f of files) {
    console.log(`${fmt(f.sizeBytes).padStart(6)}  ${f.name}`);
}
if (files.length === 0) {
    console.log('  (no files)');
}
