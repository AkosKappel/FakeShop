import { expect, test } from '@playwright/test';

import { mockApi } from './mocks';

test('the shop works from its saved catalog when the API is down', async ({
  page,
}) => {
  await mockApi(page);
  await page.route('https://dummyjson.com/**', (route) => route.abort());
  await page.goto('category/laptops');
  await expect(page.getByText(/^\d+ products$/)).toBeVisible();
  await page.goto('products/1');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Essence Mascara Lash Princess'
  );
  await page.goto('products/9999');
  await expect(
    page.getByRole('heading', { name: 'This product does not exist' })
  ).toBeVisible();
});

test.describe('with the service worker', () => {
  test.use({ serviceWorkers: 'allow' });

  test('opens any page offline after one visit', async ({ page, context }) => {
    await mockApi(page);
    await page.goto('./');
    await page.evaluate(() => navigator.serviceWorker.ready);
    await context.setOffline(true);
    // The mocks would still answer offline, so take the API down as well.
    await page.route('https://dummyjson.com/**', (route) => route.abort());

    await page.goto('products/1');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(
      'Essence Mascara Lash Princess'
    );
    // Checkout is a separate chunk that has not been opened yet.
    await page.goto('checkout');
    await expect(
      page.getByRole('heading', { name: 'Your cart is empty' })
    ).toBeVisible();
  });
});
