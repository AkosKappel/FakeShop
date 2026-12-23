import { expect, test } from '@playwright/test';

test('product pages have their own title and link preview', async ({
  request,
}) => {
  const html = await (await request.get('products/1')).text();
  expect(html).toContain(
    '<title>Essence Mascara Lash Princess | FakeShop</title>'
  );
  expect(html).toContain('href="https://fakeshop.akoskappel.dev/products/1"');
  expect(html).toMatch(/og:image"\s+content="https:\/\/cdn\.dummyjson\.com/);
});

test('personal pages stay out of search engines', async ({ request }) => {
  const noindex = '<meta name="robots" content="noindex" />';
  expect(await (await request.get('cart')).text()).toContain(noindex);
  expect(await (await request.get('products/1')).text()).not.toContain(noindex);
});

test('the sitemap lists the shop but no personal pages', async ({
  request,
}) => {
  const sitemap = await (await request.get('sitemap.xml')).text();
  const urls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  expect(urls).toContain('https://fakeshop.akoskappel.dev/products');
  expect(urls).toContain('https://fakeshop.akoskappel.dev/category/laptops');
  expect(urls).toContain('https://fakeshop.akoskappel.dev/products/1');
  expect(urls.join()).not.toMatch(/cart|checkout|orders|account|wishlist/);
  for (const url of [urls[1], urls.at(-1)!]) {
    const page = await request.get(new URL(url).pathname.slice(1));
    expect(await page.text()).toContain(`href="${url}"`);
  }
});
