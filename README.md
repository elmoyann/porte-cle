# porte-clé

A personal creative outfit journal. Remember what you wore and what inspired it — calendar and cluster views over the same local data.

**Live (after Pages is enabled):** https://elmoyann.github.io/porte-cle/

## Stack

- Vite + React + TypeScript
- IndexedDB in the browser (no server database)
- JSON export / import for backup
- GitHub Pages deploy via GitHub Actions

## Local development

```bash
npm install
npm run dev
```

Open the URL Vite prints (usually `http://localhost:5173/porte-cle/`). The app uses base path `/porte-cle/` so local and Pages URLs match.

```bash
npm run build
npm run preview
```

## Data

Outfits and inspiration stay in **IndexedDB** in your browser:

- Outfit: worn date, optional photo (file or URL), note, season / vibe / color tags
- Inspiration: link, image upload, music URL, or freeform note — paste or upload only (no scraping)

Use **Backup** in the app to export or import a JSON archive.

## GitHub Pages setup

1. Push `main` (the workflow in `.github/workflows/deploy-pages.yml` builds and deploys `dist/`).
2. In the repo on GitHub: **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. After the workflow succeeds, the site is at `https://elmoyann.github.io/porte-cle/`.

Optional manual deploy from your machine:

```bash
npm run deploy
```

That publishes `dist/` to the `gh-pages` branch. Prefer the Actions workflow when Pages is set to GitHub Actions.

## License

Personal project — use and adapt as you like.
