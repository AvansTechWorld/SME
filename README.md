# SME Tracker

An offline-first shop ledger you install like an app: sell fast, track stock in pieces and
cartons, keep customer credit (**dinau**), watch cash and mobile money, lend and borrow, and
see real profit. No server, no account, no build dependencies — the device is the database,
and an encrypted backup file is the safety net.

One codebase ships every market. Branding, currency, note denominations, payment labels,
expense categories, wording and enabled modules all come from a **client preset**; the app
itself contains no client-specific values.

---

## Quick start

```bash
node scripts/build.mjs --preset personal --out dist   # or: npm run build
node scripts/serve.mjs dist 4173                      # or: npm run serve
# open http://localhost:4173
```

`npm run check` builds both presets and runs the invariant checks.

There is nothing to install: no npm dependencies, no bundler, no framework.

---

## Presets

| Preset | Market | Money | Wording | Build |
|---|---|---|---|---|
| `presets/personal.json` | Papua New Guinea, one owner, one device | PGK `K`, kina notes and toea | `dinau` | `npm run build` |
| `presets/overseas.json` | Example overseas sale (Kenya) | KES `KSh`, 1000→5 | `credit`, `M-Pesa` | `npm run build:overseas` |

Each preset also owns its **storage namespace**, so two builds can live on one origin without
touching each other's data. `personal` deliberately reuses the keys earlier versions wrote, so
existing records keep loading after the upgrade.

**One language per build.** The interface language is fixed at build time
(`locale.lang`). There is no language switch in the app — by design, not by omission: a shop
gets one clear, fully translated interface instead of half-translated buttons. Selling the same
product in another language means another preset, not another toggle.

---

## How to customise a build

Everything a client can change lives in `presets/<name>.json` and `config/defaults.json`:
identity, currency code/symbol/decimals/position, number locale, the credit word, payment
labels, cash denominations, expense categories, theme tokens and palettes, feature flags, and
the storage namespace.

```bash
node scripts/build.mjs --preset myclient --out dist-myclient
```

See [docs/CUSTOMIZE.md](docs/CUSTOMIZE.md) for the field-by-field reference and
[docs/SETUP.md](docs/SETUP.md) for running, installing and restoring on a real phone.

---

## Business rules (unchanged, and the reason this is sellable)

- **One append-only ledger.** Every screen is derived from `S.txns` by `calc()`; editing or
  deleting any entry recalculates the lot. Nothing else holds a balance.
- **Walk-in sales need no name.** A customer is created only for credit or on purpose; an
  unpaid sale with no name is saved as *Customer 1, 2…* so the debt is never lost.
- **Cartons.** Stock is always counted in single pieces. An item with "pieces per carton" can be
  bought, counted and sold by the carton; per-piece and per-carton cost stay in sync.
- **Restock** uses weighted-average cost and is paid from a real money account. Opening stock is
  not a purchase.
- **Profit** = gross profit − expenses − stock losses − bad debts − loan interest paid
  + interest earned on money lent − loans written off. Borrowed money is not income, money lent
  is not an expense, owner drawings are not an expense.
- **Credit ageing is first-in-first-out**: a payment clears the oldest unpaid sale first.
- **Net worth** = cash + mobile + credit owed to you + stock at cost + principal still out on
  loans − money you owe.
- **Cash rounding** follows the currency's configured decimals; every figure is stored to 2 dp
  and displayed per preset.

---

## Repository layout

```
config/defaults.json     settings every preset inherits
presets/                 one JSON per client — the only place a brand or market lives
templates/               index.html and sw.js with {{TOKENS}} filled by the build
js/config.js             runtime accessor (APP) + feature flags + terminology
js/*.js                  the app: util, store, calc, ui, and one file per screen
css/app.css              design tokens and components
scripts/build.mjs        preset -> dist/ (config, theme, manifest, head, service worker)
scripts/verify.mjs       invariants: no brand literals, no secrets, every script parses
scripts/serve.mjs        dependency-free static server for checking a build
docs/                    setup and customisation guides
dist/, dist-*/           generated, git-ignored
```

Business logic (`js/calc.js`, `js/store.js`) is pure and free of DOM code. Screens are one file
each and talk to the domain through the shared `add()`/`calc()` pair. Configuration is read
through `APP` and `term()`, never through literals.

---

## Data, backup and privacy

- Records live in `localStorage` under the preset's storage key.
- **Backup** produces an encrypted `.smebak` file: AES-256-GCM with a key derived from your
  passphrase (PBKDF2-SHA256, 600,000 iterations). The derived key is cached in IndexedDB so a
  daily backup needs no typing. Forget the passphrase and the file cannot be opened by anyone.
- **Restore** replaces everything on the device — it asks first.
- CSV and plain JSON exports are available from Settings.
- There are no analytics, no telemetry, no network requests at runtime, and no third-party
  scripts. A Content-Security-Policy in the built `index.html` enforces that.

---

## Licence

Proprietary. Personal use by the copyright holder is permitted; supplying the software to a
third party or reselling a build requires a written licence. See [LICENSE](LICENSE).
