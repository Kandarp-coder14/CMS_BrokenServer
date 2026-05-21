# Use Case 2 - Memory leak / OOM

## Scenario
The CMS appears stable for a while, then dies. App logs show nothing
useful - the process was killed externally because it ran out of memory.
On Linux this is the OOM killer. In a constrained container or under
`--max-old-space-size`, V8 itself throws:

```
FATAL ERROR: Ineffective mark-compacts near heap limit
Allocation failed - JavaScript heap out of memory
```

The cause here is a classic Node leak: a global array that every request
appends to and never trims. Each request keeps a chunk of memory alive
forever.

## How to detect (in real life)

```bash
# 1. kernel log on linux - OOM killer leaves a trail
sudo journalctl -k | grep -iE "killed process|oom"

# 2. resident memory of the process over time
ps -o pid,rss,cmd -p <pid>

# 3. take a heap snapshot from the live process and compare two snapshots
#    with chrome devtools - look for objects that keep growing.
node --inspect server.js
# then connect chrome://inspect, take snapshot, wait, take another.
```

## Two scripts

| Script | What it does |
|--------|--------------|
| `npm run ops:memory:leak`  | Runs the leaking version - prints heap usage every second until V8 throws |
| `npm run ops:memory:fixed` | Same workload but without the leak - heap stays flat |

Both scripts cap the heap at 128MB via `--max-old-space-size` so you
don't have to wait minutes for the crash.

## Fix
1. **Find the leak** - heap snapshot diff, look for objects that grow forever.
2. **Stop the leak at its source** - the global cache here should be a
   bounded LRU or a per-request local variable.
3. **Add monitoring** - alert when RSS exceeds, say, 80% of the limit, so
   you find leaks before they crash the process.
4. **Add headroom** - production node processes should run with a
   `--max-old-space-size` lower than the container/VM limit, so node
   throws cleanly instead of getting OOM-killed.
