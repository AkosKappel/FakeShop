import { useState, type FormEvent } from 'react';
import { LuStar } from 'react-icons/lu';

import Field from './Field';
import type { Review } from '../lib/api';
import { useSession } from '../lib/auth';

const STARS = [1, 2, 3, 4, 5];

export default function ReviewForm({
  review,
  onSave,
  onCancel,
}: {
  /** The saved review when editing. */
  review?: Review;
  onSave: (review: Review) => void;
  onCancel: () => void;
}) {
  const user = useSession()?.user;
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [error, setError] = useState<string>();

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const text = (name: string) =>
      String(new FormData(form).get(name) ?? '').trim();
    const comment = text('comment');
    if (!comment) {
      setError('Write a few words about the product');
      form.querySelector('textarea')?.focus();
      return;
    }
    onSave({
      rating,
      comment,
      reviewerName: text('name') || 'You',
      date: new Date().toISOString(),
    });
  };

  return (
    <form className="card mb-4 max-w-2xl space-y-4 p-5" onSubmit={submit}>
      <fieldset>
        <legend className="mb-1 text-sm font-medium">Your rating</legend>
        <div className="flex">
          {STARS.map((star) => (
            <label
              key={star}
              className="relative cursor-pointer rounded-lg p-1.5 has-focus-visible:ring-2 has-focus-visible:ring-brand-500"
            >
              <input
                type="radio"
                name="rating"
                value={star}
                className="sr-only"
                required
                autoFocus={star === Math.max(rating, 1)}
                checked={rating === star}
                onChange={() => setRating(star)}
              />
              <LuStar
                className={`size-7 fill-current ${star <= rating ? 'text-amber-400' : 'text-zinc-300 dark:text-zinc-600'}`}
                aria-hidden="true"
              />
              <span className="sr-only">
                {star === 1 ? '1 star' : `${star} stars`}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
      <Field label="Your review" error={error}>
        {(props) => (
          <textarea
            {...props}
            name="comment"
            rows={3}
            maxLength={500}
            className="field h-auto py-2.5"
            defaultValue={review?.comment}
          />
        )}
      </Field>
      <Field
        label="Name (optional)"
        hint="Your review is saved in this browser only."
      >
        {(props) => (
          <input
            {...props}
            name="name"
            autoComplete="name"
            maxLength={60}
            className="field"
            defaultValue={
              review?.reviewerName ??
              (user && `${user.firstName} ${user.lastName}`)
            }
          />
        )}
      </Field>
      <div className="flex flex-wrap gap-3">
        <button type="submit" className="btn-primary">
          Save review
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
