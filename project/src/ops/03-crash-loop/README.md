# Use Case 3 - Crash loop

## Scenario
A particular page on the CMS crashes the entire Node process every time
it is visited. The supervisor (pm2/systemd/k8s) restarts it, the next
request crashes it again, and so on. Users see intermittent 502 errors
depending on whether they hit a healthy worker or one mid-restart.

The cause: an async route handler throws (or a Promise rejects) and
nothing catches it. In older Node versions an unhandled rejection only
warned; in modern Node it crashes the process by default.

## How to detect (in real life)

```bash
# 1. supervisor restart count climbs fast
pm2 list
# "restart" column going up every few seconds = crash loop

# 2. find the trace in the supervisor's stdout/stderr log
pm2 logs cms --lines 50
# look for: UnhandledPromiseRejection, "uncaughtException", or a stack
# pointing into your code.

# 3. in k8s
kubectl get pods            # "RESTARTS" climbing
kubectl logs <pod> --previous
```

## Two scripts

| Script | What it does |
|--------|--------------|
| `npm run ops:crash:break` | Runs a tiny server that crashes the process on `/boom` |
| `npm run ops:crash:fix`   | Same server with the route fixed + a global error handler |

Both run on http://localhost:4001. With break.ts, hitting
`/boom` once exits the process. With fix.ts, `/boom` returns a clean 500
and the server keeps running.

## Fix - three layers

1. **Don't let async errors escape the handler.** In express:
   ```ts
   app.get('/boom', async (req, res, next) => {
       try {
           await mightThrow();
           res.send('ok');
       } catch (err) {
           next(err);
       }
   });
   ```
   Or wrap with a helper: `app.get('/boom', asyncH(async (req, res) => { ... }))`.

2. **Add a global error middleware** so anything reaching it is logged
   and returns a 500 (rather than escaping to the process).

3. **Add a process-level safety net** (`process.on('uncaughtException')`)
   that logs and exits cleanly. The supervisor restarts you - which is
   fine for the rare bug - but you get a log line you can trace.
