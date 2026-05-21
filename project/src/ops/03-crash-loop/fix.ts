// Crash-loop demo - the FIXED server.
// Same /boom route. Now it returns a clean 500 and the process stays up.

import express, { Request, Response, NextFunction, RequestHandler } from 'express';

const app = express();

// helper that catches rejections from async handlers and forwards them
// to express's error middleware.
const asyncH = (fn: (req: Request, res: Response, next: NextFunction) => Promise<unknown>): RequestHandler =>
    (req, res, next) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };

app.get('/', (_req, res) => {
    res.send('hit /boom - should return 500 without killing the server');
});

app.get('/boom', asyncH(async (_req, _res) => {
    await new Promise((_resolve, reject) => {
        setTimeout(() => reject(new Error('database connection lost')), 10);
    });
}));

// global error middleware. anything that reaches here gets logged and
// turned into a 500 response. The process stays alive.
app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[error]', err.message);
    res.status(500).send('Internal Server Error');
});

// last line of defense - if something *still* escapes (eg sync throw
// outside express), log it and exit. The supervisor will restart us,
// but at least we leave a trace.
process.on('uncaughtException', (err) => {
    console.error('[uncaught]', err);
    process.exit(1);
});
process.on('unhandledRejection', (reason) => {
    console.error('[unhandled-rejection]', reason);
});

const PORT = 4001;
app.listen(PORT, () => {
    console.log(`[fix] listening on http://localhost:${PORT}`);
    console.log(`[fix] try:  curl http://localhost:${PORT}/boom`);
    console.log(`[fix] process should stay up and return 500.`);
});
