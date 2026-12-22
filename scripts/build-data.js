// Saves a copy of the DummyJSON catalog to public/data/products.json. The shop falls back to it when
// the API is down or the browser is offline, and scripts/prerender.js builds the product pages from it.
// The demo data rarely changes, so the copy is committed. Refresh it with `pnpm data`.
import { mkdir, writeFile } from 'node:fs/promises';

// Only the fields the shop reads, see Product in src/lib/api.ts.
const FIELDS = [
  'title',
  'price',
  'discountPercentage',
  'rating',
  'stock',
  'brand',
  'thumbnail',
  'category',
  'availabilityStatus',
  'description',
  'images',
  'tags',
  'sku',
  'weight',
  'dimensions',
  'warrantyInformation',
  'shippingInformation',
  'returnPolicy',
  'reviews',
];
const OUTPUT = new URL('../public/data/products.json', import.meta.url);

const response = await fetch(
  `https://dummyjson.com/products?limit=0&select=${FIELDS.join(',')}`
);
if (!response.ok) throw new Error(`DummyJSON returned ${response.status}`);
const { products } = await response.json();
if (!products?.length) throw new Error('DummyJSON returned no products');

for (const product of products) {
  // The shop never shows reviewer emails.
  for (const review of product.reviews) delete review.reviewerEmail;
}

await mkdir(new URL('.', OUTPUT), { recursive: true });
await writeFile(OUTPUT, `${JSON.stringify({ products })}\n`);
console.log(`Saved ${products.length} products`);
