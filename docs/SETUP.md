# Setup — from source to a phone in ten minutes

## 1. Build the preset

```bash
node scripts/build.mjs --preset personal --out dist
```

You need Node 18 or newer. There is nothing to install — no npm dependencies.

The build prints what it produced:

```
Built SME Tracker (personal, edition personal, v1.0.0)
  currency  K (PGK, 2 dp, en-PG)
  language  en (fixed at build time — no in-app switch)
  credit    "dinau" · payments Cash / Mobile banking
  modules   16 scripts, loans on, till count on
  output    dist/ (579 KB)
```

## 2. Try it locally

```bash
node scripts/serve.mjs dist 4173
```

Open `http://localhost:4173`. Do not open the repository root directly — `index.html` is a
template with `{{TOKENS}}` and only `dist/` is a finished site.

## 3. Put it on a phone

The app must be served over **HTTPS** (or `localhost`) for the service worker and the install
prompt to work.

Any static host will do: GitHub Pages (the included workflow publishes `dist/`), Cloudflare
Pages, Netlify, an S3 bucket, or a folder on your own server.

Then, on the phone:

- **Android / Chrome** — menu ⋮ → *Install app* (or *Add to Home screen*).
- **iPhone / Safari** — Share → *Add to Home Screen*.
- **Desktop Chrome or Edge** — install icon at the right end of the address bar.

Open it once with internet so the service worker can save the app for offline use.

## 4. First run

The first screen is a two-minute setup: shop name, currency symbol, cash in the till, mobile
money balance. Then the **Getting started** checklist on the Sell tab walks you through the
rest:

1. Enter the money you have now.
2. Add your items — one at a time, or paste a list from Excel (Stock → Add many). Column order:
   `name, cost, price, stock, category` and, if you sell by the carton,
   `pieces per carton, carton price`. Write a cost as `48/ctn` and stock as `5ctn` when you are
   working in cartons.
3. Add customers who already owe you, with the amount and the date they started owing. This is
   recorded as *owed from before*: not a sale, not profit, not cash — but it counts in what
   customers owe and ages from the date you give.
4. Save your bank and mobile-money account numbers, set up the locked backup, install the app.

## 5. Backups — do this on day one

Settings → **Set up locked backup** → choose a passphrase of 8+ characters.

- A backup is an encrypted `.smebak` file. Without the passphrase nobody can open it, including
  you. Write the passphrase down somewhere safe and separate.
- The app reminds you daily until you back up (you can turn the reminder off).
- Keep the files off the device: your phone's share sheet, email to yourself, a cloud drive.
- Restore: Settings → Restore → pick the file → enter the passphrase. This replaces everything
  on that device, so it asks first.

## 6. Updating

Build the new version and redeploy. Installed copies check for a new service worker on load and
offer a "Reload" banner. Because the build stamps a fresh cache name per version, an old cached
shell cannot survive alongside new scripts.

## 7. Troubleshooting

| Symptom | Cause and fix |
|---|---|
| Blank page after opening the repo folder | You are serving the source root, not `dist/`. Run the build. |
| Install button never appears | Not HTTPS, or the manifest/service worker failed to load. Check the Network tab. |
| "Could not save. Storage is blocked or full." | Private browsing, storage blocked, or the browser quota is full. Export, then free space. |
| Backup will not open | Wrong passphrase, or the file was altered. A `.smebak` cannot be repaired. |
| Figures look wrong after an edit | Everything is derived, so deleting the bad entry restores the numbers. Check Reports → History. |
