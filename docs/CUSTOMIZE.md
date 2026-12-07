# Customise — one preset per client

Nothing in `js/` or `css/app.css` should contain a client's name, market or money. To sell the
same product again, add a preset and build it.

```bash
cp presets/overseas.json presets/myclient.json
node scripts/build.mjs --preset myclient --out dist-myclient
npm run verify
```

The build validates the preset and refuses to produce a site that is missing a required field or
that contains something that looks like a credential.

---

## Overriding rules

`config/defaults.json` holds every default. A preset only needs the keys it changes; the build
deep-merges them, then stamps `version` from `package.json` and the preset name.

Precedence, lowest to highest:

1. `config/defaults.json`
2. `presets/<client>.json`
3. build flags (`--edition`) and environment (`APP_PRESET`, `APP_EDITION`)
4. the shop's own settings on the device (theme, currency symbol, reminder days)

A shop can always change its own name, currency symbol, reminder days and theme in Settings.
Everything else is decided by the build.

---

## Field reference

### identity
| Key | Meaning |
|---|---|
| `name` | App name in the header, title, manifest and install prompts. |
| `shortName` | Home-screen label. Keep it under ~12 characters. |
| `defaultShopName` | Placeholder for a brand-new install (the shop overwrites it). |
| `description` | Manifest and meta description. |
| `supportEmail` | Shown in the app's help copy when set. |
| `backupHint` | The "keep this file safe" sentence, per market. |
| `receiptFooter` | Closing line on printed and shared receipts. |

### locale
| Key | Meaning |
|---|---|
| `lang` | The interface language, fixed for this build. No in-app switch exists. |
| `dir` | `ltr` (default) or `rtl`. |
| `numberLocale` | BCP-47 locale used for digit grouping and decimal marks (`en-PG`, `en-KE`, `de-DE`). |
| `currency.code` | ISO code, used in exports and receipts metadata. |
| `currency.symbol` | What people see: `K`, `KSh `, `$`, `₦`. A trailing space is allowed. |
| `currency.decimals` | 0–3. 0 for JPY/IDR/VND, 2 for most, 3 for KWD/BHD. |
| `currency.position` | `before` (`K12.50`) or `after` (`12,50 €`). |

### terminology
| Key | Meaning |
|---|---|
| `credit` | The word used inside sentences: labels, receipts, "goes on ___". |
| `creditTitle` | The capitalised form for headings: `Dinau`, `Credit`, `Udhaar`. |

Only the words change; the accounting is identical.

### payments
Exactly two entries, in this order, with fixed ids — `calc()` depends on the `cash`/`mobile`
split. Only the labels are localised (`Mobile banking`, `M-Pesa`, `GCash`, `bKash`).

### cashDenominations
The notes and coins the till count offers, with the labels printed on them. Largest first:

```json
[{ "value": 1000, "label": "1000" }, { "value": 5, "label": "5" }]
```

Set `features.tillCount` to `false` to hide the tool entirely.

### expenseCategories
The list offered when recording an expense. `"Other"` is required and catches anything older.

### storage
| Key | Meaning |
|---|---|
| `key` / `heldKey` / `cartKey` / `backupKey` | localStorage names. Give every client its own. |
| `dbName` | IndexedDB database holding the cached backup key. |
| `filePrefix` | Start of exported file names (`sme-tracker-2026-12-07.smebak`). |

> Keep `personal`'s keys exactly as they are: earlier releases wrote them, and changing them
> would orphan a user's existing books.

### theme
`defaultPalette` plus optional `light` / `dark` token overrides (`accent`, `accentInk`,
`accentSoft`, `cta`, `ctaInk`, `ctaPress`, `headBg`, `bg`). They are emitted as
`theme.gen.css`, loaded after `app.css`, so a rebrand needs no CSS edit.

`palettes` is the set of colour schemes offered in Settings. Each needs `id`, `label`, `swatch`
and `ring`; keep the ids stable once shipped, because the chosen id is stored per device.

### features
| Flag | Effect |
|---|---|
| `loans` | Money lent and borrowed, interest calculator, late-payment alerts. |
| `tillCount` | The "Count till" tool and its button on Accounts. |
| `cartons` | Carton fields on items and the "+ ctn" tile button. |
| `returns` | Return/refund flow on a sale. |

A hidden module ships no UI entry point. Do not remove the declaration from `scripts` unless the
file itself is removed — `verify` checks that every script on disk is in the list.

### Icons and app sign
`icon.svg` is the source of truth (a 512×512 rounded tile with three ascending bars, the tallest
in brand gold). `npm run icons` rasterises it — dependency-free — into `icon-192.png`,
`icon-512.png`, `icon-maskable-512.png`, `icon-monochrome-512.png` and `apple-touch-icon.png`.
Edit the geometry and colours at the top of `scripts/icons.mjs`, then rerun it and rebuild.

### edition
A stamp for reporting and future licence checks: `personal`, `business` or `enterprise`.
It does not, on its own, hide anything — use `features` for that.

---

## Adding a new screen or module

1. Create `js/yourmodule.js`; register its view on `V` and its actions on `A`.
2. Add the file to `scripts` in `config/defaults.json` (after `ui.js`).
3. Read config through `APP` and `term()`. Never write a brand, currency symbol or note label
   into the file.
4. Set a feature flag if the module is optional, and gate its entry points with `on('flag')`.
5. Run `npm run check`.

---

## Verify before you ship

```bash
npm run check
```

It builds `personal` and `overseas`, then proves:

- every preset parses and has a locale and currency,
- no brand name, default shop name, vendor advice, hardcoded number locale or hardcoded
  denomination exists outside `presets/`,
- nothing that looks like a credential is committed,
- every `js/*.js` parses and every one is wired into the build,
- a built `index.html` and `sw.js` contain no unfilled `{{token}}`.
