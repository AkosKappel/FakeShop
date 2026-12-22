// Lists the built files in dist/sw.js, so the shop works offline after the first visit. The version is a
// hash of the page and the data, so the browser replaces its cache only when a build changed something.
import { createHash } from 'node:crypto';
import { readFile, readdir, writeFile } from 'node:fs/promises';

const dist = new URL('../dist/', import.meta.url);
const worker = new URL('sw.js', dist);

// The font files are split by alphabet; the shop only needs the Latin ones.
const assets = (await readdir(new URL('assets/', dist)))
  .filter((name) => !/-(cyrillic-ext|vietnamese)-/.test(name))
  .map((name) => `assets/${name}`);
const files = ['./', 'data/products.json', ...assets];

const hash = createHash('sha256').update(files.join());
for (const name of ['index.html', 'data/products.json']) {
  hash.update(await readFile(new URL(name, dist)));
}

const source = await readFile(worker, 'utf8');
const result = source
  .replace("'dev'", `'${hash.digest('hex').slice(0, 12)}'`)
  .replace('FILES = []', `FILES = ${JSON.stringify(files)}`);
if (result.includes("'dev'") || result.includes('FILES = []')) {
  throw new Error('public/sw.js no longer has the placeholders to fill in');
}
await writeFile(worker, result);
console.log(`Offline cache: ${files.length} files`);
