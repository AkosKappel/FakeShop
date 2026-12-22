import type { ProductSummary } from './api';
import { finalPrice } from './catalog';
import { createLocalStore, createStore, useStore } from './store';
import { pluralize } from './format';
import { toast } from './toast';

const MAX_QUANTITY = 99;

export interface CartLine {
  id: number;
  title: string;
  thumbnail: string;
  /** Unit price after discount, fixed when the item was added. */
  price: number;
  /** Unit price before discount. */
  listPrice: number;
  stock: number;
  quantity: number;
  returnPolicy?: string;
}

export function maxQuantity(stock: number): number {
  return Math.max(0, Math.min(stock, MAX_QUANTITY));
}

export function clampQuantity(quantity: number, stock: number): number {
  if (!Number.isFinite(quantity)) return 1;
  return Math.min(Math.max(Math.floor(quantity), 1), maxQuantity(stock));
}

export function addLine(
  lines: CartLine[],
  product: ProductSummary,
  quantity = 1
): CartLine[] {
  const existing = lines.find((line) => line.id === product.id);
  if (existing) {
    return setLineQuantity(lines, product.id, existing.quantity + quantity);
  }
  if (product.stock <= 0) return lines;
  return [
    ...lines,
    {
      id: product.id,
      title: product.title,
      thumbnail: product.thumbnail,
      price: finalPrice(product),
      listPrice: product.price,
      stock: product.stock,
      quantity: clampQuantity(quantity, product.stock),
      returnPolicy: product.returnPolicy,
    },
  ];
}

export function setLineQuantity(
  lines: CartLine[],
  id: number,
  quantity: number
): CartLine[] {
  return lines.map((line) =>
    line.id === id
      ? { ...line, quantity: clampQuantity(quantity, line.stock) }
      : line
  );
}

export function removeLine(lines: CartLine[], id: number): CartLine[] {
  return lines.filter((line) => line.id !== id);
}

/** Puts a removed line back at its old position (undo). */
export function restoreLine(
  lines: CartLine[],
  line: CartLine,
  index: number
): CartLine[] {
  if (lines.some((existing) => existing.id === line.id)) return lines;
  return [...lines.slice(0, index), line, ...lines.slice(index)];
}

export function cartSummary(lines: CartLine[]) {
  let count = 0;
  let subtotal = 0;
  let listTotal = 0;
  for (const line of lines) {
    count += line.quantity;
    subtotal += line.price * line.quantity;
    listTotal += line.listPrice * line.quantity;
  }
  return {
    count,
    subtotal: roundCents(subtotal),
    savings: roundCents(listTotal - subtotal),
  };
}

export function roundCents(value: number): number {
  return Math.round(value * 100) / 100;
}

export const cartStore = createLocalStore<CartLine[]>('fakeshop:cart', []);

export function useCart() {
  const lines = useStore(cartStore);
  return { lines, ...cartSummary(lines) };
}

export const cart = {
  add: (product: ProductSummary, quantity = 1) =>
    cartStore.set((lines) => addLine(lines, product, quantity)),
  setQuantity: (id: number, quantity: number) =>
    cartStore.set((lines) => setLineQuantity(lines, id, quantity)),
  remove: (id: number) => cartStore.set((lines) => removeLine(lines, id)),
  restore: (line: CartLine, index: number) =>
    cartStore.set((lines) => restoreLine(lines, line, index)),
  clear: () => cartStore.set([]),
  quantityOf: (id: number) =>
    cartStore.get().find((line) => line.id === id)?.quantity ?? 0,
};

export function addToCartWithToast(product: ProductSummary, quantity = 1) {
  if (cart.quantityOf(product.id) >= maxQuantity(product.stock)) {
    toast(`You already have all available ${product.title} in your cart`, {
      label: 'View cart',
      to: '/cart',
    });
    return;
  }
  cart.add(product, quantity);
  announceAdded(`${product.title} added to your cart`);
}

/** Adds each product that still has stock to spare, one of each by default. */
export function addAllToCartWithToast(
  products: ProductSummary[],
  quantityOf: (product: ProductSummary) => number = () => 1
) {
  const addable = products.filter(
    (product) => cart.quantityOf(product.id) < maxQuantity(product.stock)
  );
  if (addable.length === 0) {
    toast('You already have all available items in your cart', {
      label: 'View cart',
      to: '/cart',
    });
    return;
  }
  addable.forEach((product) => cart.add(product, quantityOf(product)));
  announceAdded(
    addable.length === products.length
      ? `${pluralize(addable.length, 'product', 'products')} added to your cart`
      : `${addable.length} of ${products.length} products added to your cart, the rest are not available`
  );
}

/**
 * Counts adds made in this tab, so the header can flash the mini cart. The
 * cart store itself also changes on remove and on syncs from other tabs.
 */
export const cartAdded = createStore(0);

function announceAdded(message: string) {
  cartAdded.set((count) => count + 1);
  toast(message, { label: 'View cart', to: '/cart' });
}
