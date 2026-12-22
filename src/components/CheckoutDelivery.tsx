import type { UseFormRegister } from 'react-hook-form';

import type { CartLine } from '../lib/cart';
import {
  DELIVERY_METHODS,
  addBusinessDays,
  orderTotals,
  type CheckoutForm,
  type DeliveryMethod,
} from '../lib/checkout';
import { formatPrice, formatShortDate } from '../lib/format';

export default function CheckoutDelivery({
  register,
  lines,
  promoCode,
}: {
  register: UseFormRegister<CheckoutForm>;
  lines: CartLine[];
  promoCode?: string;
}) {
  return (
    <fieldset className="card space-y-4 p-5 sm:p-6">
      <legend className="float-left mb-4 w-full text-lg font-bold">
        Delivery method
      </legend>
      <div className="clear-both grid gap-3 sm:grid-cols-2">
        {(Object.keys(DELIVERY_METHODS) as DeliveryMethod[]).map((key) => {
          const method = DELIVERY_METHODS[key];
          const cost = orderTotals(lines, key, promoCode).shipping;
          const [from, to] = method.days.map((days) =>
            formatShortDate(addBusinessDays(new Date(), days))
          );
          return (
            <label
              key={key}
              className="flex cursor-pointer gap-3 rounded-xl p-4 ring-1 ring-zinc-300 has-checked:bg-brand-50 has-checked:ring-2 has-checked:ring-brand-600 dark:ring-zinc-700 dark:has-checked:bg-brand-950"
            >
              <input
                type="radio"
                value={key}
                className="mt-1 size-4 accent-brand-600"
                {...register('delivery')}
              />
              <span className="flex-1">
                <span className="flex justify-between font-semibold">
                  {method.label}
                  <span>{cost === 0 ? 'Free' : formatPrice(cost)}</span>
                </span>
                <span className="text-sm text-zinc-600 dark:text-zinc-400">
                  Arrives {from} – {to}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
