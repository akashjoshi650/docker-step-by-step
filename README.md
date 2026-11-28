# Docker, Station by Station

**Open the notes:** https://akashjoshi650.github.io/docker-step-by-step/

Beginner-friendly Docker notes that grow as I learn. Each chapter is a "station" on a metro map; stations I haven't written yet show as dashed "coming soon" stops. Live demos, quizzes and a "Things that broke" box for every real error I hit.

It's a Progressive Web App: it can be installed on a phone or computer and works offline.

## Add a new station

1. Pick the station's `id` in `route.json` (or add a new entry there, in the order you want it on the map).
2. Write `content/<id>.md` in Markdown. Extra syntax (boxes, quizzes, demos) is listed at the top of `build.py`.
3. Run the build:

```bash
python3 build.py
```

That regenerates `chapters/*.html`, `manifest.json`, `search.json`, `data.js` and `sw.js`. The service worker cache name changes automatically, so installed apps pick up the update.

Needs Python 3 with `markdown` and `pygments` (`pip install markdown pygments`).

## Try it on your own computer

```bash
cd docker-station
python3 -m http.server 5190
```

Open http://localhost:5190. You can also double-click `index.html` to read it, but installing and offline mode only work from `https://` or `localhost`.

## How it's published

Every push to `main` runs `.github/workflows/deploy.yml`: it runs `build.py` and deploys the site to GitHub Pages. GitHub Pages must be set to **Settings → Pages → Source: GitHub Actions** (one time).
