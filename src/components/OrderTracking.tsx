import { LuCheck } from 'react-icons/lu';

import { formatShortDate } from '../lib/format';
import {
  deliveryWindow,
  skipToDelivery,
  trackingSteps,
  type Order,
} from '../lib/orders';

export default function OrderTracking({
  order,
  now,
}: {
  order: Order;
  now: number;
}) {
  const steps = trackingSteps(order, now);
  const current = steps.findLastIndex((step) => step.done);
  const delivered = current === steps.length - 1;

  return (
    <section className="card p-5 sm:p-6" aria-labelledby="tracking-heading">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="tracking-heading" className="text-lg font-bold">
            Tracking
          </h2>
          <p
            className="text-sm text-zinc-600 dark:text-zinc-400"
            aria-live="polite"
          >
            {delivered
              ? `Delivered ${formatShortDate(steps[current].at)}`
              : `Expected ${deliveryWindow(order)}`}
          </p>
        </div>
        {!delivered && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => skipToDelivery(order.number)}
          >
            Demo: skip to delivery
          </button>
        )}
      </div>
      <ol className="flex flex-col sm:flex-row">
        {steps.map((step, index) => (
          <li
            key={step.label}
            aria-current={index === current ? 'step' : undefined}
            className="relative flex flex-1 gap-3 pb-6 last:pb-0 sm:flex-col sm:pb-0"
          >
            {index > 0 && (
              <span
                className={`absolute bottom-full left-[0.9375rem] h-6 w-0.5 sm:top-[0.9375rem] sm:right-full sm:bottom-auto sm:left-auto sm:h-0.5 sm:w-[calc(100%-2rem)] ${step.done ? 'bg-emerald-600' : 'bg-zinc-200 dark:bg-zinc-700'}`}
                aria-hidden="true"
              />
            )}
            <span
              className={`flex size-8 shrink-0 items-center justify-center rounded-full ${step.done ? 'bg-emerald-600 text-white' : 'ring-2 ring-zinc-300 ring-inset dark:ring-zinc-700'}`}
              aria-hidden="true"
            >
              {step.done && <LuCheck className="size-4" />}
            </span>
            <span className="text-sm">
              <span className="block font-semibold">
                {step.label}
                {!step.done && <span className="sr-only"> (not yet)</span>}
              </span>
              <span className="text-zinc-600 dark:text-zinc-400">
                {formatShortDate(step.at)}
              </span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}
