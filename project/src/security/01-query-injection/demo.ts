// Demo server with TWO login endpoints - one vulnerable, one safe.
// Run:  npm run sec:injection:demo

import express, { Request, Response } from 'express';
import bcrypt from 'bcryptjs';

type DemoUser = {
    username: string;
    passwordHash: string;
    role: 'admin' | 'editor';
};

// in-memory user list, seeded
const users: DemoUser[] = [
    {
        username: 'admin',
        passwordHash: bcrypt.hashSync('admin123', 10),
        role: 'admin'
    },
    {
        username: 'editor',
        passwordHash: bcrypt.hashSync('editor456', 10),
        role: 'editor'
    }
];

const app = express();
app.use(express.urlencoded({ extended: true }));

// -------------------- vulnerable --------------------
// builds a "where clause" string from user input and evaluates it.
// Function() is just eval with a different name. NEVER do this in
// real code - this is the in-memory equivalent of building a SQL
// string with concatenation.
app.post('/login-vuln', (req: Request, res: Response) => {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!username || !password) {
        res.status(400).send('username and password required');
        return;
    }

    // BAD: concatenated into the predicate
    const predicateSrc = `return u.username === '${username}' && '${password}' !== ''`;
    let pred: (u: DemoUser) => boolean;
    try {
        pred = new Function('u', predicateSrc) as (u: DemoUser) => boolean;
    } catch {
        res.status(401).send('Invalid credentials');
        return;
    }

    const match = users.find(pred);
    if (!match) {
        res.status(401).send('Invalid credentials');
        return;
    }
    res.send('Welcome ' + match.username + ' (' + match.role + ') [vulnerable route]');
});

// -------------------- safe --------------------
// no string-building. username is just a value compared with ===.
// then we verify the password with bcrypt.
app.post('/login-safe', async (req: Request, res: Response) => {
    const { username, password } = req.body as { username?: string; password?: string };
    if (!username || !password) {
        res.status(400).send('username and password required');
        return;
    }

    const user = users.find(u => u.username === username);
    if (!user) {
        res.status(401).send('Invalid credentials');
        return;
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
        res.status(401).send('Invalid credentials');
        return;
    }
    res.send('Welcome ' + user.username + ' (' + user.role + ') [safe route]');
});

const PORT = 4002;
app.listen(PORT, () => {
    console.log(`demo listening on http://localhost:${PORT}`);
    console.log('');
    console.log('try these:');
    console.log(`  curl -i -X POST http://localhost:${PORT}/login-vuln -d "username=admin&password=admin123"`);
    console.log(`  curl -i -X POST http://localhost:${PORT}/login-vuln -d "username=admin' || '1'==='1&password=x"`);
    console.log(`  curl -i -X POST http://localhost:${PORT}/login-safe -d "username=admin' || '1'==='1&password=x"`);
});
