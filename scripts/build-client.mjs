/**
 * dsh-posf-studio — build `client.js` from `src/*.js`.
 *
 * The browser half has to ship as ONE artifact: the client module loader only
 * resolves package specifiers from its module table, so relative imports are
 * not available. We keep the source split for readability and concatenate the
 * slices here — no bundler, no dependencies, no transforms.
 *
 *   node scripts/build-client.mjs            # write client.js
 *   node scripts/build-client.mjs --check    # fail if client.js is stale
 *
 * Slices share one function scope (they are concatenated inside the module
 * factory), so declarations can be used across files as long as the order in
 * FILES respects evaluation order.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const FILES = [
  '00-envelope.js',
  '10-strings.js',
  '20-model.js',
  '30-export.js',
  '40-app.js',
  '50-css.js',
  '60-register.js',
];

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..');

const parts = FILES.map((name) => {
  const body = readFileSync(join(root, 'src', name), 'utf8');
  return `/* ===== src/${name} ===== */\n${body}`;
});
// Slices partition the original lines; one newline between slices restores them.
// The final slice already ends with the file's trailing newline.
const output = parts.join('\n');

const target = join(root, 'client.js');
// A Windows clone with `core.autocrlf=true` checks this file out with CRLF while
// the concatenation above is LF, so compare normalized text: the stale check is
// about content, not line endings.
const normalizeEol = (text) => text.replace(/\r\n/g, '\n');
if (process.argv.includes('--check')) {
  const current = readFileSync(target, 'utf8');
  if (normalizeEol(current) !== normalizeEol(output)) {
    console.error('client.js is stale — run: node scripts/build-client.mjs');
    process.exit(1);
  }
  console.log('client.js is up to date');
} else {
  writeFileSync(target, output, 'utf8');
  const lineCount = output.split('\n').length - 1;
  console.log(`client.js <- ${FILES.length} modules (${lineCount} lines)`);
}
