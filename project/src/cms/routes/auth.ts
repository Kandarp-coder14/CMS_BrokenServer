import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { store } from '../store';

export const authRouter = Router();

authRouter.get('/login', (_req: Request, res: Response) => {
    res.render('login', { error: null });
});

authRouter.post('/login', async (req: Request, res: Response) => {
    const { username, password } = req.body as { username?: string; password?: string };

    if (!username || !password) {
        return res.render('login', { error: 'Username and password required' });
    }

    // Safe lookup: we hand the username straight to a typed find function.
    // No string concatenation, no query language involved at all.
    // The vulnerable version (see security/01-query-injection) uses an
    // eval-based "query" to demonstrate what the bad pattern looks like.
    const user = store.findUserByUsername(username);
    if (!user) {
        return res.render('login', { error: 'Invalid credentials' });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
        return res.render('login', { error: 'Invalid credentials' });
    }

    req.session.user = { id: user.id, username: user.username, role: user.role };
    res.redirect('/articles');
});

authRouter.get('/logout', (req: Request, res: Response) => {
    req.session.destroy(() => res.redirect('/'));
});
