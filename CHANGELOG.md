# Changelog

All notable changes to this product. The version comes from `package.json` and is stamped into
every build.

## [1.0.0] — productised release

### Added
- **Client presets.** One JSON per client (`presets/*.json`) resolved against
  `config/defaults.json`: identity, currency code/symbol/decimals/position, number locale,
  credit terminology, payment labels, cash denominations, expense categories, theme tokens,
  feature flags and storage namespace. No brand or market value lives in the app code.
- **Zero-dependency build** (`scripts/build.mjs`): emits `config.gen.js`, `theme.gen.css`,
  `manifest.webmanifest`, `index.html`, `sw.js` and the assets into `dist/`. Validates the
  preset and refuses to ship anything credential-shaped.
- **Invariant checks** (`scripts/verify.mjs`): no hardcoded brand/currency/denominations outside
  presets, no committed credentials, every script parses and is wired in, no unfilled template
  tokens in a build.
- **Personal preset** for Papua New Guinea — PGK, kina and toea denominations, `dinau` wording,
  every module on, English only — keeping the existing storage keys so current data still loads.
- **Overseas preset** (Kenya) proving the same codebase resells: KES, `M-Pesa`, `credit`
  wording, its own storage namespace.
- **Feature flags** for loans, till counting, cartons and returns.
- Documentation: this changelog, `docs/SETUP.md`, `docs/CUSTOMIZE.md`; `.gitignore`,
  `.env.example`, and a proprietary `LICENSE`.

### Changed
- `index.html` and `sw.js` are now build templates in `templates/`; only `dist/` is deployed.
- Money and quantity formatting read the preset's locale, currency symbol, position and decimals
  instead of a hardcoded `en-US` two-decimal format.
- Till-count denominations come from the preset instead of PNG banknotes in the source.
- The service worker is network-first for the document and cache-first for assets, with the
  cache name generated per version and preset (one source of truth with the app version).
- A strict Content-Security-Policy is emitted in the built page.
- The GitHub Pages workflow builds and verifies a preset and publishes `dist/` only, instead of
  uploading the whole repository.
- Theme palettes are defined once, in the preset, and emitted as CSS.

### Fixed
- Two diverging version numbers (`APP_VER` in Settings vs the service-worker cache) are now one.
- The backup file's crypto constants are documented as format constants so a rebrand cannot
  silently break existing `.smebak` files.
