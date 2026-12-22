import type {
  FieldErrors,
  UseFormRegister,
  UseFormSetValue,
} from 'react-hook-form';
import { LuLock } from 'react-icons/lu';

import Field from './Field';
import {
  formatCardNumber,
  formatExpiry,
  isValidCardNumber,
  isValidCvv,
  isValidExpiry,
  type CheckoutForm,
} from '../lib/checkout';

const TEST_CARD = '4242 4242 4242 4242';

export default function CheckoutPayment({
  register,
  errors,
  setValue,
}: {
  register: UseFormRegister<CheckoutForm>;
  errors: FieldErrors<CheckoutForm>;
  setValue: UseFormSetValue<CheckoutForm>;
}) {
  return (
    <section
      className="card space-y-4 p-5 sm:p-6"
      aria-labelledby="payment-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="payment-heading" className="text-lg font-bold">
          Payment
        </h2>
        <p className="flex items-center gap-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          <LuLock className="size-3.5" aria-hidden="true" />
          Demo only: nothing is charged, only the last 4 digits are kept
        </p>
      </div>
      <p className="rounded-xl bg-zinc-100 px-3 py-2 text-sm dark:bg-zinc-800">
        Use the test card <strong className="font-mono">{TEST_CARD}</strong>,
        any future date and any 3 digits.{' '}
        <button
          type="button"
          className="link cursor-pointer"
          onClick={() => {
            setValue('cardNumber', TEST_CARD, { shouldValidate: true });
            setValue(
              'expiry',
              formatExpiry(`12${(new Date().getFullYear() + 3) % 100}`),
              { shouldValidate: true }
            );
            setValue('cvv', '123', { shouldValidate: true });
          }}
        >
          Fill it in
        </button>
      </p>
      <div className="grid gap-4 sm:grid-cols-4">
        <Field
          label="Card number"
          error={errors.cardNumber?.message}
          className="sm:col-span-2"
        >
          {(props) => (
            <input
              {...props}
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 1234 1234 1234"
              className="field font-mono"
              {...register('cardNumber', {
                required: 'Enter your card number',
                validate: (value) =>
                  isValidCardNumber(value) || 'This card number is not valid',
                onChange: (event) =>
                  setValue('cardNumber', formatCardNumber(event.target.value)),
              })}
            />
          )}
        </Field>
        <Field label="Expiry (MM/YY)" error={errors.expiry?.message}>
          {(props) => (
            <input
              {...props}
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/YY"
              className="field font-mono"
              {...register('expiry', {
                required: 'Enter the expiry date',
                validate: (value) =>
                  isValidExpiry(value) || 'Enter a future date as MM/YY',
                onChange: (event) =>
                  setValue('expiry', formatExpiry(event.target.value)),
              })}
            />
          )}
        </Field>
        <Field label="CVC" error={errors.cvv?.message}>
          {(props) => (
            <input
              {...props}
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="123"
              maxLength={4}
              className="field font-mono"
              {...register('cvv', {
                required: 'Enter the 3 or 4 digit code',
                validate: (value) =>
                  isValidCvv(value) || 'Enter the 3 or 4 digit code',
              })}
            />
          )}
        </Field>
      </div>
    </section>
  );
}
