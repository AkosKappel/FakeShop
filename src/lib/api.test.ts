import { afterEach, describe, expect, it, vi } from 'vitest';

import { getProduct, isNotFound } from './api';

const snapshot = { products: [{ id: 1, title: 'Saved copy' }] };

/** Answers API requests with `api` and requests for the saved copy with `snapshot`. */
function mockFetch(api: () => Response) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string) =>
      url.startsWith('https://') ? api() : Response.json(snapshot)
    )
  );
}

afterEach(() => vi.unstubAllGlobals());

describe('getProduct', () => {
  // Loaded products stay cached, so each test asks for a different one.
  it('uses the saved copy when the API cannot be reached', async () => {
    mockFetch(() => {
      throw new TypeError('Failed to fetch');
    });
    expect(await getProduct('1')).toMatchObject({ title: 'Saved copy' });
    await expect(getProduct('2')).rejects.toSatisfy(isNotFound);
  });

  it('uses the saved copy when the API fails', async () => {
    mockFetch(() => new Response(null, { status: 503 }));
    await expect(getProduct('3')).rejects.toSatisfy(isNotFound);
  });

  it('trusts the API when it says a product does not exist', async () => {
    mockFetch(() => new Response(null, { status: 404 }));
    await expect(getProduct('4')).rejects.toSatisfy(isNotFound);
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
