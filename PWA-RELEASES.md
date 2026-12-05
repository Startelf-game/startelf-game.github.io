# STARTELF PWA releases

Every game release must update these four version locations together in a single commit:

- `version.json`: increment the numeric version and write short release notes.
- `index.html`: update `data-startelf-build` and every local script's `?v=` query.
- `sw.js`: update the BUILD argument at the end of the file.
- `career-v2.js`: update `window.STARTELF_RELEASE`.

The waiting service worker is activated only after player approval. Active matches and player creation are protected from reloads; the current localStorage career and archives are retained. The app checks version.json on startup, foreground, reconnect and once a minute while visible. Do not share caches or data with other origins or repositories.
