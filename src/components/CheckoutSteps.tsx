import { LuCheck } from 'react-icons/lu';

export default function CheckoutSteps() {
  const steps = ['Cart', 'Details', 'Confirmation'];
  return (
    <ol
      className="mb-8 flex items-center gap-2 text-sm font-medium"
      aria-label="Checkout steps"
    >
      {steps.map((step, index) => (
        <li key={step} className="flex items-center gap-2">
          {index > 0 && (
            <span
              className="h-px w-6 bg-zinc-300 sm:w-12 dark:bg-zinc-700"
              aria-hidden="true"
            />
          )}
          <span
            aria-current={index === 1 ? 'step' : undefined}
            className={`flex size-7 items-center justify-center rounded-full text-xs font-bold ${index === 0 ? 'bg-emerald-600 text-white' : index === 1 ? 'bg-brand-600 text-white' : 'bg-zinc-200 text-zinc-600 dark:bg-zinc-800 dark:text-zinc-400'}`}
          >
            {index === 0 ? (
              <LuCheck className="size-4" aria-label="Done:" />
            ) : (
              index + 1
            )}
          </span>
          <span className={index === 2 ? 'text-zinc-500' : ''}>{step}</span>
        </li>
      ))}
    </ol>
  );
}
