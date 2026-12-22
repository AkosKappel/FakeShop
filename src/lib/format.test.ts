import { describe, expect, it } from 'vitest';

import { flagEmoji, formatPrice, pluralize, formatPolicy } from './format';

describe('format', () => {
  it('turns a region code into a flag emoji', () => {
    expect(flagEmoji('GB')).toBe('🇬🇧');
    expect(flagEmoji('sk')).toBe('🇸🇰');
  });

  it('formats prices, including zero', () => {
    expect(formatPrice(0)).toBe('$0.00');
    expect(formatPrice(1299.5)).toBe('$1,299.50');
  });

  it('pluralizes', () => {
    expect(pluralize(1, 'item', 'items')).toBe('1 item');
    expect(pluralize(3, 'item', 'items')).toBe('3 items');
  });
});

describe('formatPolicy', () => {
  it('writes periods as adjectives and leaves other texts alone', () => {
    expect(formatPolicy('3 months warranty')).toBe('3-month warranty');
    expect(formatPolicy('5 year warranty')).toBe('5-year warranty');
    expect(formatPolicy('7 days return policy')).toBe('7-day return policy');
    expect(formatPolicy('No return policy')).toBe('No return policy');
  });
});
