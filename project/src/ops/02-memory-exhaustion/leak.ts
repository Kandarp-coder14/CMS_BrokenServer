export {};

// Demonstrates a memory leak. Run via `npm run ops:memory:leak` which
// caps the heap at 128MB so it crashes in seconds instead of minutes.
//
// The leak pattern - a module-level array that grows per request and
// never shrinks - is one of the most common in real apps. Common
// real-world versions of this same bug:
//   - middleware that pushes req/res into a global for "debugging"
//   - event listeners added per request but never removed
//   - caches with no size cap

// each fake "request" leaks an array of strings.
// strings live on the V8 JS heap (unlike Buffer.alloc which is external
// memory and bypasses --max-old-space-size). so this leak actually
// trips the heap cap and crashes within seconds.
type Leaked = { id: number; payload: string[] };
const leakedRequests: Leaked[] = [];

function handleFakeRequest(i: number): void {
    // ~1MB per request: 1000 strings, ~1KB each
    const payload: string[] = [];
    for (let k = 0; k < 1000; k++) {
        payload.push('x'.repeat(1000) + '_' + i + '_' + k);
    }
    leakedRequests.push({ id: i, payload });

    if (i % 5 === 0) {
        const m = process.memoryUsage();
        console.log(
            `req ${i.toString().padStart(4)} | ` +
            `rss=${(m.rss / 1024 / 1024).toFixed(0)}MB | ` +
            `heapUsed=${(m.heapUsed / 1024 / 1024).toFixed(0)}MB | ` +
            `leakedRequests.length=${leakedRequests.length}`
        );
    }
}

console.log('starting workload with 128MB heap cap. expecting OOM soon...');
console.log('');

let i = 0;
const timer = setInterval(() => {
    try {
        handleFakeRequest(++i);
    } catch (e) {
        clearInterval(timer);
        console.log('');
        console.log('CRASH:', (e as Error).message);
    }
}, 50);

process.on('uncaughtException', (err) => {
    console.log('');
    console.log('uncaught:', err.message);
    process.exit(1);
});
