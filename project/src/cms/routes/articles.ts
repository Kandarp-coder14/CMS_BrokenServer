import { Router, Request, Response, NextFunction } from 'express';
import { store } from '../store';

export const articlesRouter = Router();

function requireLogin(req: Request, res: Response, next: NextFunction): void {
    if (!req.session.user) {
        res.redirect('/login');
        return;
    }
    next();
}

articlesRouter.get('/', requireLogin, (_req, res) => {
    res.render('articles', { articles: store.listArticles() });
});

articlesRouter.get('/new', requireLogin, (_req, res) => {
    res.render('new_article');
});

articlesRouter.post('/new', requireLogin, (req: Request, res: Response) => {
    const { title, body } = req.body as { title?: string; body?: string };
    if (!title || !body) {
        res.status(400).send('title and body required');
        return;
    }
    store.addArticle(title, body, req.session.user!.id);
    res.redirect('/articles');
});
