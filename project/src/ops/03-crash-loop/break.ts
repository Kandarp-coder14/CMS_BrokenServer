// Crash-loop demo - the BROKEN server.
// Hit http://localhost:4001/boom and the whole process exits.

import express, { Request, Response } from 'express';

const app = express();

app.get('/', (_req: Request, res: Response) => {
    res.send('hit /boom to crash the server');
});

// BAD: async handler whose rejection is not caught.
// in modern node this kills the process with UnhandledPromiseRejection.
app.get('/boom', async (_req: Request, _res: Response) => {
    // simulate something deep in the call stack rejecting
    await new Promise((_resolve, reject) => {
        setTimeout(() => reject(new Error('database connection lost')), 10);
    });
});

const PORT = 4001;
app.listen(PORT, () => {
    console.log(`[break] listening on http://localhost:${PORT}`);
    console.log(`[break] try:  curl http://localhost:${PORT}/boom`);
    console.log(`[break] the process will exit after that request.`);
});
