// @vitest-environment jsdom

import { describe, expect, it } from 'vitest';

import type { CartLine } from './cart';
import { orderTotals } from './checkout';
import {
  orderStatus,
  refundFor,
  returnDays,
  returnState,
  trackingSteps,
  type Order,
} from './orders';

const line = (id: number, price: number, returnPolicy?: string): CartLine => ({
  id,
  title: `Item ${id}`,
  thumbnail: '',
  price,
  listPrice: price,
  stock: 10,
  quantity: 2,
  returnPolicy,
});

const lines = [
  line(1, 10, 'No return policy'),
  line(2, 30, '7 days return policy'),
];

// Friday morning; three business days later is Wednesday 2026-10-14.
const order: Order = {
  number: 'FS-1',
  placedAt: new Date(2026, 9, 9, 10).toISOString(),
  lines,
  totals: orderTotals(lines, 'standard', 'FAKE10'),
  delivery: 'standard',
  shipping: {
    email: '',
    fullName: '',
    address: '',
    city: '',
    zip: '',
    country: 'GB',
  },
  cardLast4: '4242',
};
const at = (day: number, hour = 12) => new Date(2026, 9, day, hour).getTime();

describe('tracking', () => {
  it('follows the order date in business days', () => {
    expect(orderStatus(order, at(9, 11))).toBe('Placed');
    expect(orderStatus(order, at(11))).toBe('Packed');
    expect(orderStatus(order, at(12))).toBe('Shipped');
    expect(orderStatus(order, at(14))).toBe('Delivered');
    expect(orderStatus({ ...order, delivery: 'express' }, at(12))).toBe(
      'Delivered'
    );
  });

  it('counts an order newer than the open page as placed', () => {
    expect(orderStatus(order, at(9, 9))).toBe('Placed');
  });

  it('finishes every step at once when the wait is skipped', () => {
    const deliveredAt = new Date(2026, 9, 9, 10, 5);
    const skipped = { ...order, deliveredAt: deliveredAt.toISOString() };
    const steps = trackingSteps(skipped, at(9, 10));
    expect(steps.every((step) => step.done)).toBe(true);
    expect(steps.every((step) => step.at <= deliveredAt)).toBe(true);
  });
});

describe('returns', () => {
  it('reads the return window from the product policy', () => {
    expect(returnDays('90 days return policy')).toBe(90);
    expect(returnDays('No return policy')).toBe(0);
    expect(returnDays(undefined)).toBe(30);
  });

  it('is open from delivery until the window ends, once per item', () => {
    expect(returnState(order, lines[0], at(15)).status).toBe('never');
    expect(returnState(order, lines[1], at(20)).status).toBe('open');
    expect(returnState(order, lines[1], at(22)).status).toBe('closed');
    const returned = {
      ...order,
      returns: [{ lineIds: [2], reason: '', requestedAt: '', refund: 0 }],
    };
    expect(returnState(returned, lines[1], at(15)).status).toBe('returned');
  });

  it('refunds what was paid, without the promo discount or delivery', () => {
    expect(refundFor(order, [2])).toBe(54);
    expect(refundFor(order, [1, 2])).toBe(72);
  });
});
