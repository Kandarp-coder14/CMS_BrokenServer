# Vulnerability 2 - Exposed .env / config file

## What's the bug
A common production misconfig: the application folder contains a `.env`
or `config.env` file with database passwords, API keys, JWT secrets, etc.
That same folder is also the document root served by nginx (or
Express's `express.static`). So anyone can fetch `/.env` and read every
secret.

This is one of the most common findings on Shodan / dorking - people
scan the internet for `.env` files and get instant cloud access.

## Demo

```bash
npm run sec:env:demo
```

Starts two tiny servers:

- http://localhost:4003 - vulnerable: serves the whole folder, including dotfiles
- http://localhost:4004 - safe: same files, but dotfiles are blocked

There's a fake `.env` in the demo folder with realistic-looking secrets.

Try in another terminal:

```bash
curl -i http://localhost:4003/.env    # leaks
curl -i http://localhost:4004/.env    # 404
```

Or use the probe script that tries a bunch of common dotfile paths:

```bash
npm run sec:env:probe
```

## Detection

```bash
# from outside
curl -i https://target.example.com/.env
curl -i https://target.example.com/.git/config

# inside the server - find any .env under a webroot
sudo find /var/www /opt -name ".env" -o -name "*.env"

# in git history (secrets accidentally committed)
git log --all -p -S 'AWS_SECRET' | head
```

## Fix - belt and braces

1. **Keep secrets out of the document root.** Move `config.env` to
   `/etc/cms/config.env` (or `/run/secrets/`) and `chmod 600`. Inject
   into the process via systemd `EnvironmentFile=`, Docker `--env-file`,
   k8s Secrets, etc.

2. **Block hidden files at the edge.** Express:
   ```ts
   app.use((req, res, next) => {
       if (req.path.split('/').some(seg => seg.startsWith('.'))) {
           res.status(404).end();
           return;
       }
       next();
   });
   app.use(express.static('public'));
   ```
   nginx:
   ```nginx
   location ~ /\. { deny all; return 404; }
   ```

3. **If a secret was ever exposed, rotate it.** Don't just block the
   URL - assume someone scraped it and rotate the value.
