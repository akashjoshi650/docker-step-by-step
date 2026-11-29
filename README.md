# Docker, Station by Station

**Open the notes:** https://akashjoshi650.github.io/docker-step-by-step/

Beginner-friendly Docker notes that grow as I learn. Each chapter is a "station" on a metro map; stations I haven't written yet show as dashed "coming soon" stops. Live demos, quizzes and a "Things that broke" box for every real error I hit.

It's a **Progressive Web App (PWA)**: install it on your phone or computer and it opens in its own window and works **offline**.

## Install it as an app

- **Windows / Mac (Chrome or Edge):** open the site → click **Install app** in the top bar (or the install icon in the address bar).
- **Android (Chrome):** open the site → **Install app** (or menu ⋮ → *Install app*).
- **iPhone / iPad (Safari):** open the site → Share → **Add to Home Screen**.

After the first visit, all stations, demos and fonts are saved on the device. Your "done" progress is saved on that device too.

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
