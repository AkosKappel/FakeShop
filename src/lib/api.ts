export const API_URL = 'https://dummyjson.com';
// A copy of the same data, saved by scripts/build-data.js.
const SNAPSHOT_URL = `${import.meta.env.BASE_URL}data/products.json`;
export const TIMEOUT = 8000;

const SUMMARY_FIELDS = [
  'title',
  'price',
  'discountPercentage',
  'rating',
  'stock',
  'brand',
  'thumbnail',
  'category',
  'availabilityStatus',
  'returnPolicy',
].join(',');

export interface ProductSummary {
  id: number;
  title: string;
  price: number;
  discountPercentage: number;
  rating: number;
  stock: number;
  brand?: string;
  thumbnail: string;
  category: string;
  availabilityStatus: string;
  returnPolicy?: string;
}

export interface Review {
  rating: number;
  comment: string;
  date: string;
  reviewerName: string;
}

export interface Product extends ProductSummary {
  description: string;
  images: string[];
  tags: string[];
  sku: string;
  weight: number;
  dimensions: { width: number; height: number; depth: number };
  warrantyInformation: string;
  shippingInformation: string;
  returnPolicy: string;
  reviews: Review[];
}

class ApiError extends Error {
  readonly status: number;

  constructor(status: number, path: string) {
    super(`Request to ${path} failed with status ${status}`);
    this.name = 'ApiError';
    this.status = status;
  }
}

const cache = new Map<string, Promise<unknown>>();

// Responses are cached for the lifetime of the tab: the demo data never
// changes, and back/forward navigation should not refetch.
function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  let request = cache.get(key) as Promise<T> | undefined;
  if (!request) {
    request = load();
    cache.set(key, request);
    request.catch(() => cache.delete(key));
  }
  return request;
}

async function fetchJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT) });
  if (!response.ok) throw new ApiError(response.status, url);
  return response.json() as Promise<T>;
}

const getSnapshot = () =>
  cached(SNAPSHOT_URL, () => fetchJson<{ products: Product[] }>(SNAPSHOT_URL));

/** Asks the API, and uses the saved copy when it is down, slow or offline. */
function getWithFallback<T>(
  path: string,
  fromSnapshot: (products: Product[]) => T
): Promise<T> {
  return cached(path, () =>
    fetchJson<T>(API_URL + path).catch(async (error) => {
      if (isNotFound(error)) throw error;
      return fromSnapshot((await getSnapshot()).products);
    })
  );
}

// The whole catalog is about 8 kB gzipped, so lists, search, filters and
// paging all run on one cached request.
let loadedCatalog: ProductSummary[] | undefined;

export async function getCatalog(): Promise<ProductSummary[]> {
  const data = await getWithFallback<{ products: ProductSummary[] }>(
    `/products?limit=0&select=${SUMMARY_FIELDS}`,
    (products) => ({ products })
  );
  loadedCatalog = data.products;
  return data.products;
}

/** The product's summary if the catalog has already loaded, without waiting. */
export function peekProduct(id: string | number): ProductSummary | undefined {
  return loadedCatalog?.find((product) => String(product.id) === String(id));
}

/** Shared name, so the card image morphs into the product page image. */
export const productImageTransition = (id: number) => `product-image-${id}`;

export function getProduct(id: string | number): Promise<Product> {
  const path = `/products/${encodeURIComponent(id)}`;
  return getWithFallback(path, (products) => {
    const product = products.find((p) => String(p.id) === String(id));
    if (!product) throw new ApiError(404, path);
    return product;
  });
}

export function getProducts(ids: number[]): Promise<Product[]> {
  return Promise.all(ids.map((id) => getProduct(id)));
}

export function isNotFound(error: unknown): boolean {
  return error instanceof ApiError && [400, 404].includes(error.status);
}
