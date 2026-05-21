# Vulnerability 4 - Directory traversal

## What's the bug
A download endpoint takes a filename from the URL and reads that file
from a "downloads" folder:

```
GET /download?file=report.pdf
-> reads <BASE>/report.pdf
```

If the code does `fs.readFile(BASE + '/' + req.query.file)`, the attacker
sends `../../package.json` (or `../../../etc/passwd` on Linux) to climb
out of the base folder. The server reads whatever file the process has
permission to.

URL-encoded variants (`%2E%2E%2F`) and double-encoded ones bypass naive
string checks too.

## Demo

```bash
npm run sec:traversal:demo
```

Two endpoints on http://localhost:4006:
- `/download-vuln?file=...`
- `/download-safe?file=...`

Try:

```bash
# normal download works for both
curl -i "http://localhost:4006/download-vuln?file=report.txt"

# vulnerable: reads the project's package.json (outside the downloads folder!)
curl -i "http://localhost:4006/download-vuln?file=../../../../package.json"

# safe: blocks it
curl -i "http://localhost:4006/download-safe?file=../../../../package.json"
# -> 403 Forbidden
```

## Detection

```bash
# grep access logs for traversal patterns and url-encoded forms
grep -E "\.\./|%2e%2e|%2E%2E|%252e" /var/log/nginx/access.log

# code review - any file read that combines a base path with user input
grep -rn "fs.readFile.*req\." src/
grep -rn "res.sendFile.*req\." src/
grep -rn "path.join.*req\." src/
```

## Fix

Resolve the requested path to an absolute path, then check it is still
inside the allowed base directory. `path.resolve()` collapses `..` so we
know the final location is correct.

Key lines (also in [src/cms/routes/download.ts](../../cms/routes/download.ts)):

```ts
const full = path.resolve(BASE, requested);
if (!full.startsWith(BASE + path.sep)) {
    return res.status(403).send('Forbidden');
}
```

Common mistakes to avoid:
- `includes('..')` - bypassed by URL encoding and by absolute paths.
- Manually stripping `..` - attacker sends `....//` which becomes `../`
  after one pass.
- Hardcoding `/` as a separator - breaks on Windows. Use `path.sep`.
