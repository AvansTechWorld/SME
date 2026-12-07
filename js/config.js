/* Runtime configuration.
   The build step (scripts/build.mjs) writes the resolved client preset to config.gen.js as
   window.__APP__. Nothing in the app may hardcode a brand, currency, denomination, payment
   label, expense category or module list: read it from APP instead.
   If the app is opened without a build, the fallback below keeps it working (PNG defaults). */
const APP = (() => {
  const FALLBACK = {
    version: '1.0.0',
    edition: 'personal',
    identity: {
      /* Neutral fallback: a real build always replaces this from presets/<client>.json. */
      name: 'Shop Ledger', shortName: 'Shop Ledger', defaultShopName: 'My Store',
      description: 'Shop stock, sales, customer dinau and money. Works offline.',
      supportEmail: '', backupHint: 'Send it somewhere safe, like a cloud drive or your own email.',
      receiptFooter: 'Thank you'
    },
    locale: { lang: 'en', numberLocale: 'en-PG', dateFormat: 'YYYY-MM-DD', currency: { code: 'PGK', symbol: 'K', decimals: 2, position: 'before' } },
    terminology: { credit: 'dinau', creditTitle: 'Dinau' },
    payments: [{ id: 'cash', label: 'Cash' }, { id: 'mobile', label: 'Mobile banking' }],
    cashDenominations: [
      { value: 100, label: 'K100' }, { value: 50, label: 'K50' }, { value: 20, label: 'K20' },
      { value: 10, label: 'K10' }, { value: 5, label: 'K5' }, { value: 2, label: 'K2' },
      { value: 1, label: 'K1' }, { value: 0.5, label: '50t' }, { value: 0.2, label: '20t' },
      { value: 0.1, label: '10t' }, { value: 0.05, label: '5t' }
    ],
    expenseCategories: ['Transport', 'Airtime', 'Packaging', 'Rent', 'Other'],
    storage: {
      key: 'sme.tracker.v1', heldKey: 'sme.tracker.held', cartKey: 'sme.tracker.cart',
      backupKey: 'sme.tracker.bk', dbName: 'sme-keys', filePrefix: 'sme-tracker'
    },
    theme: {
      defaultPalette: 'lagoon',
      palettes: [
        { id: 'lagoon', label: 'Mint', swatch: '#059669', ring: '#FBBF24' },
        { id: 'ocean', label: 'Indigo', swatch: '#4F46E5', ring: '#F97316' },
        { id: 'orchid', label: 'Violet', swatch: '#9333EA', ring: '#FACC15' },
        { id: 'slate', label: 'Graphite', swatch: '#1F2937', ring: '#22C55E' },
        { id: 'coral', label: 'Coral', swatch: '#E11D48', ring: '#FBBF24' }
      ],
      light: {}, dark: {}
    },
    features: { loans: true, tillCount: true, cartons: true, returns: true },
    scripts: []
  };
  const merge = (a, b) => {
    if (!b || typeof b !== 'object' || Array.isArray(b)) return b === undefined ? a : b;
    const o = Array.isArray(a) ? a.slice() : { ...a };
    for (const k in b) o[k] = merge(o[k], b[k]);
    return o;
  };
  return merge(FALLBACK, (typeof window !== 'undefined' && window.__APP__) || {});
})();

/* Feature flags. Modules check these instead of shipping their own branches. */
const on = k => !!(APP.features && APP.features[k]);
/* A preset word, with a safe English fallback so a missing key never prints "undefined". */
const term = (k, d) => (APP.terminology && APP.terminology[k]) || d || k;
