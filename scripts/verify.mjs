#!/usr/bin/env node
/* Product checks that must stay true for every client build:
   1. every preset resolves and validates
   2. no brand or marketplace literal is hardcoded outside presets/
   3. no credential-looking value anywhere in tracked source
   4. every js file parses, and every js file is in the build list
   5. no unfilled template tokens in a built output
   Run: npm run verify */
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = p => readFileSync(join(ROOT, p), 'utf8');
const problems = [];
const fail = (where, msg) => problems.push(`${where}: ${msg}`);

const SKIP_DIRS = new Set(['.git', 'node_modules', 'dist', 'dist-overseas', 'screenshots']);
const walk = (dir, out = []) => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(e.name)) continue;
    const full = join(dir, e.name);
    if (e.isDirectory()) walk(full, out);
    else out.push(full.slice(ROOT.length + 1).split('\\').join('/'));
  }
  return out;
};
const files = walk(ROOT);
const sources = files.filter(f => /\.(js|mjs|json|html|css|md|yml|webmanifest)$/.test(f));

/* 1. Presets. */
const presets = readdirSync(join(ROOT, 'presets')).filter(f => f.endsWith('.json'));
if (!presets.length) fail('presets/', 'no presets found');
for (const p of presets) {
  try { JSON.parse(read(`presets/${p}`)); } catch (e) { fail(`presets/${p}`, 'invalid JSON: ' + e.message); }
}
for (const p of presets) {
  const raw = read(`presets/${p}`);
  if (!/"locale"/.test(raw)) fail(`presets/${p}`, 'missing locale block');
  if (!/"currency"/.test(raw)) fail(`presets/${p}`, 'missing currency');
}

/* 2. Brand and marketplace literals belong to presets only. */
const BRAND = /\bSME Tracker\b/;
/* js/config.js is the neutral fallback a build always overrides, so it may hold the
   placeholder shop name; every other file must read it from APP. */
const LITERALS = [
  { re: /'My Store'/, why: 'default shop name', allow: ['js/config.js'] },
  { re: /Proton Drive/, why: 'vendor-specific backup advice' },
  { re: /\ben-US\b/, why: 'hardcoded number locale' },
  { re: /KDEN\s*=\s*\[\[/, why: 'hardcoded cash denominations' }
];
/* This file defines the patterns below, so it cannot also be scanned by them. */
const SELF = 'scripts/verify.mjs';
for (const f of sources) {
  if (f === SELF) continue;
  if (f.startsWith('presets/') || f.startsWith('docs/') || f === 'README.md' || f === 'CHANGELOG.md') continue;
  const body = read(f);
  if (BRAND.test(body)) fail(f, 'contains the brand name "SME Tracker" — read APP.identity.name instead');
  for (const l of LITERALS) {
    if (l.allow && l.allow.includes(f)) continue;
    if (l.re.test(body)) fail(f, `hardcodes ${l.why} — move it into a preset`);
  }
}

/* 3. Credentials never live in the repo. */
const CREDENTIAL = /(sk_(?:live|test)_|AKIA[0-9A-Z]{16}|-{5}BEGIN (?:RSA |EC )?PRIVATE KEY-{5}|api[_-]?key\s*[:=]\s*["'][^"']{12,})/i;
for (const f of files) {
  if (f.startsWith('.env') && f !== '.env.example') continue;
  if (CREDENTIAL.test(read(f))) fail(f, 'looks like a committed credential');
}

/* 4. Every script parses and is wired into the build. */
const jsFiles = files.filter(f => /^js\/.*\.js$/.test(f)).sort();
const defaults = JSON.parse(read('config/defaults.json'));
for (const f of jsFiles) {
  try { execFileSync(process.execPath, ['--check', join(ROOT, f)], { stdio: 'pipe' }); }
  catch (e) { fail(f, 'syntax error: ' + (e.stderr ? e.stderr.toString().split('\n')[0] : e.message)); }
  if (!defaults.scripts.includes(f)) fail(f, 'is not listed in config/defaults.json scripts (it would not ship)');
}
for (const s of defaults.scripts) if (!existsSync(join(ROOT, s))) fail('config/defaults.json', `lists a missing script ${s}`);
if (defaults.scripts[0] !== 'js/errors.js' || defaults.scripts[1] !== 'js/config.js')
  fail('config/defaults.json', 'the load order must start with js/errors.js then js/config.js');

/* 5. Built output, when present, has no template leftovers. */
for (const out of ['dist', 'dist-overseas']) {
  const idx = join(ROOT, out, 'index.html');
  if (!existsSync(idx)) continue;
  const html = read(`${out}/index.html`);
  if (html.includes('{{')) fail(`${out}/index.html`, 'unfilled template token');
  const sw = read(`${out}/sw.js`);
  if (sw.includes('{{')) fail(`${out}/sw.js`, 'unfilled template token');
  if (!html.includes('config.gen.js')) fail(`${out}/index.html`, 'config.gen.js is not loaded first');
}

/* Report. */
if (problems.length) {
  console.error(`verify: ${problems.length} problem${problems.length === 1 ? '' : 's'}\n`);
  for (const p of problems) console.error('  ✗ ' + p);
  process.exit(1);
}
console.log(`verify: ok — ${presets.length} presets, ${jsFiles.length} scripts, ${sources.length} files checked`);
console.log('  no hardcoded brand, currency, denomination or credential found outside presets/');
