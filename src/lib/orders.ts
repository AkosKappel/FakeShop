import { getCatalog } from './api';
import { addAllToCartWithToast, roundCents, type CartLine } from './cart';
import {
  DELIVERY_METHODS,
  addBusinessDays,
  type DeliveryMethod,
  type OrderTotals,
} from './checkout';
import { formatShortDate } from './format';
import { pickByIds } from './lists';
import { createLocalStore, useStore } from './store';
import { toast } from './toast';

export interface ShippingAddress {
  email: string;
  fullName: string;
  address: string;
  city: string;
  zip: string;
  country: string;
}

export const RETURN_REASONS = [
  'Changed my mind',
  'Does not fit or suit me',
  'Arrived damaged',
  'Not as described',
] as const;

export interface OrderReturn {
  lineIds: number[];
  reason: string;
  requestedAt: string;
  refund: number;
}

export interface Order {
  number: string;
  placedAt: string;
  lines: CartLine[];
  totals: OrderTotals;
  promoCode?: string;
  delivery: DeliveryMethod;
  shipping: ShippingAddress;
  /** Only the last four digits are ever stored. */
  cardLast4: string;
  /** Set when the visitor skips the wait, otherwise delivery follows the order date. */
  deliveredAt?: string;
  returns?: OrderReturn[];
}

export const ordersStore = createLocalStore<Order[]>('fakeshop:orders', []);

// The address (never payment details) is remembered to prefill the next checkout.
export const addressStore = createLocalStore<ShippingAddress | null>(
  'fakeshop:address',
  null
);

export function useOrders() {
  return useStore(ordersStore);
}

export function newOrderNumber(now = Date.now()): string {
  return `FS-${now.toString(36).toUpperCase()}`;
}

export function saveOrder(order: Order) {
  ordersStore.set((orders) => [order, ...orders]);
}

export function deliveryWindow(order: Order): string {
  const placed = new Date(order.placedAt);
  const [from, to] = DELIVERY_METHODS[order.delivery].days.map((days) =>
    formatShortDate(addBusinessDays(placed, days))
  );
  return `${from} – ${to}`;
}

function updateOrder(number: string, change: (order: Order) => Order) {
  ordersStore.set((orders) =>
    orders.map((order) => (order.number === number ? change(order) : order))
  );
}

/** The day the order arrives: the first day of the promised window. */
export function deliveryDate(order: Order): Date {
  if (order.deliveredAt) return new Date(order.deliveredAt);
  const [days] = DELIVERY_METHODS[order.delivery].days;
  return addBusinessDays(new Date(order.placedAt), days);
}

export interface TrackingStep {
  label: string;
  at: Date;
  done: boolean;
}

const HOUR = 60 * 60 * 1000;

/** Nothing really ships, so the progress is worked out from the order date. */
export function trackingSteps(order: Order, now: number): TrackingStep[] {
  const placed = new Date(order.placedAt);
  const delivered = deliveryDate(order);
  const steps = [
    { label: 'Placed', at: placed },
    { label: 'Packed', at: new Date(placed.getTime() + 2 * HOUR) },
    {
      label: 'Shipped',
      at:
        order.delivery === 'express'
          ? new Date(placed.getTime() + 12 * HOUR)
          : addBusinessDays(placed, 1),
    },
    { label: 'Delivered', at: delivered },
  ];
  return steps.map(({ label, at }) => ({
    label,
    at: at > delivered ? delivered : at,
    // `now` is when the page was opened. An order placed since then in another tab, or just marked
    // as delivered, can be newer.
    done: Boolean(order.deliveredAt) || at <= placed || at.getTime() <= now,
  }));
}

export function orderStatus(order: Order, now: number): string {
  if (order.returns?.length) return 'Return requested';
  return trackingSteps(order, now).findLast((step) => step.done)!.label;
}

export function skipToDelivery(number: string) {
  updateOrder(number, (order) => ({
    ...order,
    deliveredAt: new Date().toISOString(),
  }));
}

const DEFAULT_RETURN_DAYS = 30;

/** "30 days return policy" → 30, "No return policy" → 0. */
export function returnDays(policy?: string): number {
  // Orders from before the shop saved the policy.
  if (policy === undefined) return DEFAULT_RETURN_DAYS;
  return Number(/^(\d+) days/.exec(policy)?.[1] ?? 0);
}

export type ReturnState =
  { status: 'open' | 'closed'; until: Date } | { status: 'never' | 'returned' };

/** Whether an item of a delivered order can still be sent back. */
export function returnState(
  order: Order,
  line: CartLine,
  now: number
): ReturnState {
  if (order.returns?.some(({ lineIds }) => lineIds.includes(line.id))) {
    return { status: 'returned' };
  }
  const days = returnDays(line.returnPolicy);
  if (days === 0) return { status: 'never' };
  const until = deliveryDate(order);
  until.setDate(until.getDate() + days);
  return { status: until.getTime() >= now ? 'open' : 'closed', until };
}

/** What the customer paid for these items, so a promo discount is taken off. Delivery is not refunded. */
export function refundFor(order: Order, lineIds: number[]): number {
  const { subtotal, discount } = order.totals;
  const items = order.lines
    .filter((line) => lineIds.includes(line.id))
    .reduce((sum, line) => sum + line.price * line.quantity, 0);
  return roundCents(items * (1 - discount / subtotal));
}

export function requestReturn(
  number: string,
  lineIds: number[],
  reason: string
) {
  updateOrder(number, (order) => ({
    ...order,
    returns: [
      ...(order.returns ?? []),
      {
        lineIds,
        reason,
        requestedAt: new Date().toISOString(),
        refund: refundFor(order, lineIds),
      },
    ],
  }));
}

/** Puts the same items in the cart again, at today's price and stock. */
export async function buyAgain(order: Order) {
  const quantities = new Map(
    order.lines.map((line) => [line.id, line.quantity])
  );
  try {
    addAllToCartWithToast(
      pickByIds(await getCatalog(), [...quantities.keys()]),
      (product) => quantities.get(product.id)!
    );
  } catch {
    toast('Could not load the products, please try again');
  }
}
