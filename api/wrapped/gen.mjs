#!/usr/bin/env node
// Generate the embedded translations from the frontend locale packs.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const FRONT = path.join(here, '..', '..', 'frontend', 'src');
const out = path.join(here, 'copy.json');

const { WRAPPED_PUSH } = await import(pathToFileURL(path.join(FRONT, 'lib', 'wrapped-copy.js')));
const langs = fs.readdirSync(path.join(FRONT, 'locales')).filter(f => /^[a-zA-Z-]+\.js$/.test(f)).map(f => f.slice(0, -3)).sort();
const copy = { en: WRAPPED_PUSH };
for (const lang of langs) {
  const pack = (await import(pathToFileURL(path.join(FRONT, 'locales', lang + '.js')))).default;
  copy[lang] = { title: pack[WRAPPED_PUSH.title] || WRAPPED_PUSH.title, body: pack[WRAPPED_PUSH.body] || WRAPPED_PUSH.body };
}
const text = JSON.stringify(copy, null, 2) + '\n';

if (process.argv.includes('--check')) {
  if (fs.readFileSync(out, 'utf8').replace(/\r\n/g, '\n') !== text) {
    console.error('copy.json is out of date: run go generate in api/wrapped');
    process.exit(1);
  }
} else {
  fs.writeFileSync(out, text);
}
