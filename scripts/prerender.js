// Writes one HTML file per page into dist/ after `vite build`. Each is the normal app shell with its own
// title, description, canonical URL and social preview, so GitHub Pages answers deep links with 200
// instead of the 404 fallback, and shared links show the right product. `products/1.html` is served as
// `/products/1`, the same address the app links to.
// Also writes 404.html (which opens the app for any other address) and sitemap.xml.
// Keep the titles in step with the <title> each page in src/pages sets after loading.
import { mkdir, readFile, writeFile } from 'node:fs/promises';

import { CATEGORY_GROUPS, categoryName } from '../src/lib/catalog.ts';

const SITE = 'https://fakeshop.akoskappel.dev/';
const dist = new URL('../dist/', import.meta.url);

const shell = await readFile(new URL('index.html', dist), 'utf8');
const { products } = JSON.parse(
  await readFile(new URL('data/products.json', dist), 'utf8')
);

const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** Replaces what `pattern` matches between its two groups, and fails when index.html has changed. */
function fill(html, pattern, value) {
  if (!pattern.test(html)) throw new Error(`index.html has no ${pattern}`);
  return html.replace(
    pattern,
    (_, before, after) => before + escape(value) + after
  );
}

const meta = (name) =>
  new RegExp(`(<meta\\s+(?:name|property)="${name}"\\s+content=")[^"]*(")`);
const canonical = /(<link rel="canonical" href=")[^"]*(")/;

function render({ path, title, description, image, noindex }) {
  const fields = [
    [/(<title>)[^<]*(<\/title>)/, title],
    [canonical, SITE + path],
    [meta('description'), description],
    [meta('og:title'), title],
    [meta('og:description'), description],
    [meta('og:url'), SITE + path],
    // A product photo is square, so it gets the small preview card.
    ...(image
      ? [
          [meta('og:image'), image],
          [meta('twitter:card'), 'summary'],
        ]
      : []),
  ];
  const html = fields.reduce(
    (result, [pattern, value]) => fill(result, pattern, value),
    shell
  );
  return noindex
    ? html.replace('</head>', '<meta name="robots" content="noindex" /></head>')
    : html;
}

const page = (path, name, description, image) => ({
  path,
  title: `${name} | FakeShop`,
  description,
  image,
});

const publicPages = [
  page(
    'products',
    'All products',
    'Browse the whole FakeShop catalog: search by name, brand or category and filter by price, rating, stock and sale.'
  ),
  page(
    'categories',
    'Categories',
    'Every FakeShop department and category, from fashion and beauty to electronics and groceries.'
  ),
  page(
    'about',
    'About',
    'What FakeShop is, what it can do, how it is built and where its demo data comes from.'
  ),
  ...CATEGORY_GROUPS.flatMap((group) =>
    group.categories.map((slug) =>
      page(
        `category/${slug}`,
        categoryName(slug),
        `${categoryName(slug)} at FakeShop, a demo online store. Filter by price, rating and brand, and sort by the biggest discount.`
      )
    )
  ),
  ...products.map((product) =>
    page(
      `products/${product.id}`,
      product.title,
      product.description,
      product.thumbnail
    )
  ),
];

// These show what is saved in the visitor's browser, so they have nothing for search engines.
const personalPages = [
  page('cart', 'Cart (0)', 'The products in your FakeShop cart.'),
  page('checkout', 'Checkout', 'Check out a pretend order at FakeShop.'),
  page('wishlist', 'Wishlist', 'Products you saved for later at FakeShop.'),
  page(
    'compare',
    'Compare products',
    'Compare FakeShop products side by side.'
  ),
  page('orders', 'Your orders', 'Demo orders placed in this browser.'),
  page('account', 'Sign in', 'Sign in to FakeShop with a demo account.'),
];

for (const entry of [
  ...publicPages,
  ...personalPages.map((personal) => ({ ...personal, noindex: true })),
]) {
  const file = new URL(`${entry.path}.html`, dist);
  await mkdir(new URL('.', file), { recursive: true });
  await writeFile(file, render(entry));
}

// Unknown addresses must not claim to be the home page.
await writeFile(
  new URL('404.html', dist),
  shell.replace(/\s*<link rel="canonical"[^>]*>/, '')
);

const urls = ['', ...publicPages.map((entry) => entry.path)]
  .map((path) => `  <url><loc>${SITE}${path}</loc></url>\n`)
  .join('');
await writeFile(
  new URL('sitemap.xml', dist),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}</urlset>\n`
);

console.log(`Prerendered ${publicPages.length + personalPages.length} pages`);
