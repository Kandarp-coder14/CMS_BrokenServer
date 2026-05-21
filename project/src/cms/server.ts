// Mini CMS - entry point.
// All routes are wired here. The data layer is an in-memory store
// (see store.ts) so no database setup is needed.

import express, { Request, Response, NextFunction } from 'express';
import session from 'express-session';
import path from 'path';

import { authRouter } from './routes/auth';
import { articlesRouter } from './routes/articles';
import { uploadRouter } from './routes/upload';
import { downloadRouter } from './routes/download';

declare module 'express-session' {
    interface SessionData {
        user?: { id: number; username: string; role: string };
    }
}

const app = express();

app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

app.use(session({
    secret: process.env.SESSION_SECRET ?? 'dev-secret-change-me',
    resave: false,
    saveUninitialized: false,
    cookie: { httpOnly: true, maxAge: 1000 * 60 * 60 }
}));

// make session user available inside ejs templates
app.use((req: Request, res: Response, next: NextFunction) => {
    res.locals.user = req.session.user ?? null;
    next();
});

app.use('/', authRouter);
app.use('/articles', articlesRouter);
app.use('/upload', uploadRouter);
app.use('/download', downloadRouter);

app.get('/', (_req, res) => {
    res.render('home');
});

app.get('/healthz', (_req, res) => {
    res.json({ ok: true, time: new Date().toISOString() });
});

app.use((_req, res) => {
    res.status(404).send('Not Found');
});

const PORT = Number(process.env.PORT ?? 3000);
app.listen(PORT, () => {
    console.log(`CMS running on port ${PORT}`);
    console.log(`open http://localhost:${PORT}`);
    console.log(`default login: admin / admin123`);
});
