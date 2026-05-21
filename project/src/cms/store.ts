// In-memory data store. Stands in for the database so the project has
// zero external dependencies. Seeded with one admin user and a few articles.

import bcrypt from 'bcryptjs';

export type User = {
    id: number;
    username: string;
    passwordHash: string;
    role: 'admin' | 'editor';
};

export type Article = {
    id: number;
    title: string;
    body: string;
    authorId: number;
    createdAt: Date;
};

class Store {
    users: User[] = [];
    articles: Article[] = [];
    private nextUserId = 1;
    private nextArticleId = 1;

    seed(): void {
        // default admin user - password is 'admin123'
        // (yes this is weak on purpose - see security/04 in older versions)
        const hash = bcrypt.hashSync('admin123', 10);
        this.users.push({
            id: this.nextUserId++,
            username: 'admin',
            passwordHash: hash,
            role: 'admin'
        });

        this.articles.push({
            id: this.nextArticleId++,
            title: 'Welcome to the mini CMS',
            body: 'This is the first article. Edit it from /articles/new.',
            authorId: 1,
            createdAt: new Date()
        });
    }

    findUserByUsername(username: string): User | undefined {
        return this.users.find(u => u.username === username);
    }

    addArticle(title: string, body: string, authorId: number): Article {
        const a: Article = {
            id: this.nextArticleId++,
            title,
            body,
            authorId,
            createdAt: new Date()
        };
        this.articles.push(a);
        return a;
    }

    listArticles(): Article[] {
        return [...this.articles].sort(
            (a, b) => b.createdAt.getTime() - a.createdAt.getTime()
        );
    }
}

export const store = new Store();
store.seed();
