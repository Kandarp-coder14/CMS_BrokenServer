# Use Case 1 - Disk full (ENOSPC)

## Scenario
Editors complain uploads fail with HTTP 500. App log shows:

```
Error: ENOSPC: no space left on device, write
```

On a real server you'd run `df -h` and find the root partition at 100%.
Usually it's the uploads folder slowly growing forever because nobody
cleans up.

Since this project has no real filesystem to fill, we simulate it.
The `FakeDisk` class wraps a folder with a byte quota. Once you exceed
it, writes throw `ENOSPC` - same error type a real disk gives.

## Three scripts

| Script | What it does |
|--------|--------------|
| `npm run ops:disk:break` | Fills the fake disk to 100% by writing junk files |
| `npm run ops:disk:detect` | Mimics `df -h` + `du -sh` to show what's full and where |
| `npm run ops:disk:fix` | Cleans up old files and reports freed space |

## Detection (in real life)

```bash
df -h                          # which partition is full?
sudo du -sh /opt/cms/uploads   # confirm uploads is the culprit
sudo find /opt/cms/uploads -type f -size +50M -ls
```

## Fix (in real life)

Short term: delete old uploads or move them to a bigger volume.

```bash
sudo find /opt/cms/uploads -mtime +365 -delete
```

Long term: move the uploads folder to a separate, larger volume and
symlink it back:

```bash
sudo systemctl stop cms
sudo rsync -av /opt/cms/uploads/ /mnt/bigdisk/cms-uploads/
sudo mv /opt/cms/uploads /opt/cms/uploads.old
sudo ln -s /mnt/bigdisk/cms-uploads /opt/cms/uploads
sudo systemctl start cms
```

Plus a monitoring check that pages when any partition crosses 85%.
