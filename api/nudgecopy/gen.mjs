#!/usr/bin/env node
// Generate the embedded translations from the frontend locale packs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const FRONT = path.join(here, '..', '..', 'frontend', 'src');
const out = path.join(here, 'copy.json');

const { NUDGE_COPY } = await import(pathToFileURL(path.join(FRONT, 'lib', 'nudge.js')));
const langs = fs.readdirSync(path.join(FRONT, 'locales')).filter(f => /^[a-zA-Z-]+\.js$/.test(f)).map(f => f.slice(0, -3)).sort();
const copy = { en: NUDGE_COPY };
for (const lang of langs) {
  const pack = (await import(pathToFileURL(path.join(FRONT, 'locales', lang + '.js')))).default;
  const tr = s => pack[s] || s;
  copy[lang] = Object.fromEntries(Object.entries(NUDGE_COPY).map(([tone, c]) => [tone, { title: tr(c.title), lines: c.lines.map(tr) }]));
}
const text = JSON.stringify(copy, null, 2) + '\n';

if (process.argv.includes('--check')) {
  if (fs.readFileSync(out, 'utf8').replace(/\r\n/g, '\n') !== text) {
    console.error('copy.json is out of date: run go generate in api/nudgecopy');
    process.exit(1);
  }
} else {
  fs.writeFileSync(out, text);
}
