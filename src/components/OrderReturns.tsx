import { useState } from 'react';

import Field from './Field';
import type { CartLine } from '../lib/cart';
import { formatDate, formatPrice } from '../lib/format';
import {
  RETURN_REASONS,
  deliveryDate,
  refundFor,
  requestReturn,
  returnState,
  type Order,
} from '../lib/orders';
import { toast } from '../lib/toast';

export default function OrderReturns({
  order,
  now,
}: {
  order: Order;
  now: number;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [reason, setReason] = useState<string>(RETURN_REASONS[0]);

  const delivered =
    order.deliveredAt !== undefined || deliveryDate(order).getTime() <= now;
  const items = order.lines.map((line) => ({
    line,
    state: returnState(order, line, now),
  }));
  const canReturn = items.some(({ state }) => state.status === 'open');

  const note = ({ state }: (typeof items)[number]) => {
    switch (state.status) {
      case 'open':
        return `Return until ${formatDate(state.until)}`;
      case 'closed':
        return `Returns closed on ${formatDate(state.until)}`;
      case 'never':
        return 'This product cannot be returned';
      case 'returned':
        return 'Return requested';
    }
  };

  const toggle = (line: CartLine) =>
    setSelected((ids) =>
      ids.includes(line.id)
        ? ids.filter((id) => id !== line.id)
        : [...ids, line.id]
    );

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="returns-heading">
      <h2 id="returns-heading" className="mb-1 text-lg font-bold">
        Returns
      </h2>
      {!delivered ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          You can return items here once the order is delivered.
        </p>
      ) : (
        <form
          className="space-y-5"
          onSubmit={(event) => {
            event.preventDefault();
            requestReturn(order.number, selected, reason);
            setSelected([]);
            toast('Return requested. Just pretend, so keep the box.');
          }}
        >
          <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
            {items.map((item) => (
              <li key={item.line.id}>
                <label className="flex items-center gap-3 py-3 has-enabled:cursor-pointer">
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-brand-600"
                    disabled={item.state.status !== 'open'}
                    checked={selected.includes(item.line.id)}
                    onChange={() => toggle(item.line)}
                  />
                  <span className="min-w-0">
                    <span className="block font-medium">
                      {item.line.quantity} × {item.line.title}
                    </span>
                    <span className="text-sm text-zinc-600 dark:text-zinc-400">
                      {note(item)}
                    </span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
          {canReturn && (
            <div className="flex flex-wrap items-end gap-4">
              <Field label="Reason" className="min-w-56 flex-1">
                {(props) => (
                  <select
                    {...props}
                    className="select-field"
                    value={reason}
                    onChange={(event) => setReason(event.target.value)}
                  >
                    {RETURN_REASONS.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                )}
              </Field>
              <button
                type="submit"
                className="btn-primary"
                disabled={selected.length === 0}
              >
                {selected.length === 0
                  ? 'Choose items to return'
                  : `Return for ${formatPrice(refundFor(order, selected))}`}
              </button>
            </div>
          )}
          {order.returns?.map((entry) => (
            <p
              key={entry.requestedAt}
              className="rounded-xl bg-zinc-100 px-4 py-3 text-sm dark:bg-zinc-800"
            >
              Requested on {formatDate(entry.requestedAt)} ({entry.reason}).
              Pretend refund of <strong>{formatPrice(entry.refund)}</strong> to
              card •••• {order.cardLast4}.
            </p>
          ))}
        </form>
      )}
    </section>
  );
}
