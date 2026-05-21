// Fix script - deletes the junk files written by break.ts so writes
// succeed again. In real life this would be either:
//   - deleting old uploads (find -mtime +N -delete)
//   - moving uploads to a bigger volume and symlinking

import { FakeDisk, DISK_ROOT, DISK_CAPACITY } from './fakeDisk';

const disk = new FakeDisk(DISK_ROOT, DISK_CAPACITY);

const before = disk.usedBytes();
const files = disk.list();

console.log(`before: ${(before / 1024).toFixed(1)} KB used in ${files.length} files`);

// delete the demo "upload-" files that break.ts created
let removed = 0;
for (const f of files) {
    if (f.name.startsWith('upload-')) {
        disk.delete(f.name);
        removed++;
    }
}

const after = disk.usedBytes();
console.log(`removed ${removed} files`);
console.log(`after:  ${(after / 1024).toFixed(1)} KB used`);
console.log(`freed:  ${((before - after) / 1024).toFixed(1)} KB`);
console.log('');
console.log('writes should work again. run break.ts to verify.');
