Persistent backup-status pill for the top bar — the product's core reassurance ("بياناتي في أمان").

```jsx
<BackupPill status="ok" time="النهارده 10:42م" />
<BackupPill status="stale" time="امبارح 9:10م" />
```

`status`: ok (green ✅), syncing (amber ↻), stale (red ⚠️). Keep it always visible.
