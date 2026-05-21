export {};

// Same workload as leak.ts but without the leak.
// Each request's buffer is scoped to the function and freed once the
// function returns - V8 collects it on the next GC pass.
// Run via `npm run ops:memory:fixed`.

function handleFakeRequest(i: number): void {
    // same shape of work as leak.ts but the array is local - V8 collects
    // it on the next GC pass after this function returns.
    const payload: string[] = [];
    for (let k = 0; k < 1000; k++) {
        payload.push('x'.repeat(1000) + '_' + i + '_' + k);
    }
    // touch it so V8 doesn't optimize the allocation away
    if (payload.length !== 1000) throw new Error('impossible');

    if (i % 5 === 0) {
        const m = process.memoryUsage();
        console.log(
            `req ${i.toString().padStart(4)} | ` +
            `rss=${(m.rss / 1024 / 1024).toFixed(0)}MB | ` +
            `heapUsed=${(m.heapUsed / 1024 / 1024).toFixed(0)}MB`
        );
    }
}

console.log('same workload as leak.ts but properly scoped. heap should stay flat.');
console.log('press ctrl+c to stop.');
console.log('');

let i = 0;
setInterval(() => handleFakeRequest(++i), 50);
