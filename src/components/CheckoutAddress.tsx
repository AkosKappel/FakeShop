import type { FieldErrors, UseFormRegister } from 'react-hook-form';
import { Link } from 'react-router';

import Field from './Field';
import type { CheckoutForm } from '../lib/checkout';
import { COUNTRIES } from '../lib/countries';
import { flagEmoji } from '../lib/format';

const required = (label: string) => ({
  required: `Enter your ${label}`,
  validate: (value: string) => value.trim() !== '' || `Enter your ${label}`,
});

export default function CheckoutAddress({
  register,
  errors,
  signedIn,
}: {
  register: UseFormRegister<CheckoutForm>;
  errors: FieldErrors<CheckoutForm>;
  signedIn: boolean;
}) {
  return (
    <section
      className="card space-y-4 p-5 sm:p-6"
      aria-labelledby="contact-heading"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="contact-heading" className="text-lg font-bold">
          Contact and delivery address
        </h2>
        {signedIn ? (
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Filled in from your account
          </p>
        ) : (
          <Link to="/account?next=/checkout" className="link text-sm">
            Sign in to fill this in
          </Link>
        )}
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Email"
          error={errors.email?.message}
          hint="Saved with the order in this browser only. No email is sent."
          className="sm:col-span-2"
        >
          {(props) => (
            <input
              {...props}
              type="email"
              autoComplete="email"
              className="field"
              {...register('email', {
                required: 'Enter your email',
                pattern: {
                  value: /^\S+@\S+\.\S+$/,
                  message: 'Enter a valid email, like name@example.com',
                },
              })}
            />
          )}
        </Field>
        <Field
          label="Full name"
          error={errors.fullName?.message}
          className="sm:col-span-2"
        >
          {(props) => (
            <input
              {...props}
              autoComplete="name"
              className="field"
              {...register('fullName', required('full name'))}
            />
          )}
        </Field>
        <Field
          label="Street address"
          error={errors.address?.message}
          className="sm:col-span-2"
        >
          {(props) => (
            <input
              {...props}
              autoComplete="street-address"
              className="field"
              {...register('address', required('street address'))}
            />
          )}
        </Field>
        <Field label="City" error={errors.city?.message}>
          {(props) => (
            <input
              {...props}
              autoComplete="address-level2"
              className="field"
              {...register('city', required('city'))}
            />
          )}
        </Field>
        <Field label="Postal code" error={errors.zip?.message}>
          {(props) => (
            <input
              {...props}
              autoComplete="postal-code"
              className="field"
              {...register('zip', {
                ...required('postal code'),
                pattern: {
                  value: /^[A-Za-z0-9][A-Za-z0-9 -]{1,9}$/,
                  message: 'Enter a valid postal code',
                },
              })}
            />
          )}
        </Field>
        <Field
          label="Country"
          error={errors.country?.message}
          className="sm:col-span-2"
        >
          {(props) => (
            <select
              {...props}
              autoComplete="country"
              className="select-field"
              {...register('country', { required: 'Choose a country' })}
            >
              {COUNTRIES.map(({ code, name }) => (
                <option key={code} value={code}>
                  {`${flagEmoji(code)} ${name}`}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>
    </section>
  );
}
