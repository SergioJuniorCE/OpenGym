#!/usr/bin/env node
/* Does coach/core/ still load under plain node?
 *
 * The core is imported by two runtimes: MCP under Node and the frontend under Vite.
 * Vite forgives things node does not — `?raw`, `import.meta.glob`, JSON without an import
 * attribute — so a change made with the frontend in mind can leave vitest green and break MCP
 * at startup. mcp/scripts/check-node-loadable.mjs exists because exactly that happened
 * once. Run by bare `node` on purpose — being outside vitest IS the check.
 */
import { readdirSync } from 'node:fs';

const CORE = new URL('./core/', import.meta.url);
const files = readdirSync(CORE).filter(f => f.endsWith('.js')).sort();
const adapters = readdirSync(new URL('adapters/', CORE)).filter(f => f.endsWith('.js')).sort().map(f => 'adapters/' + f);

let failed = 0;
for (const m of [...files, ...adapters]) {
  try {
    await import(new URL(m, CORE));
    console.log(`  ok    core/${m}`);
  } catch (e) {
    failed++;
    console.error(`  FAIL  core/${m} — ${e.message}`);
  }
}
if (failed) {
  console.error(`\n${failed} module(s) do not load under plain node.`);
  process.exit(1);
}
console.log('\ncoach/core loads under plain node.');
