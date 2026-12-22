import { useRef, useState } from 'react';

import Rating from './Rating';
import ReviewForm from './ReviewForm';
import type { Product, Review } from '../lib/api';
import { formatDate } from '../lib/format';
import { deleteReview, saveReview, useOwnReview } from '../lib/reviews';
import { toast } from '../lib/toast';

function ReviewText({ review }: { review: Review }) {
  return (
    <>
      <Rating rating={review.rating} />
      <p className="font-medium wrap-anywhere">“{review.comment}”</p>
      <p className="text-sm wrap-anywhere text-zinc-500 dark:text-zinc-400">
        {review.reviewerName} · {formatDate(review.date)}
      </p>
    </>
  );
}

export default function ProductReviews({ product }: { product: Product }) {
  const ownReview = useOwnReview(product.id);
  const [writing, setWriting] = useState(false);
  const heading = useRef<HTMLHeadingElement>(null);

  // The button or form that had the focus is gone, so keep keyboard users in this section.
  const close = () => {
    setWriting(false);
    heading.current?.focus();
  };

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-heading"
      className="scroll-mt-32"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2
          id="reviews-heading"
          ref={heading}
          tabIndex={-1}
          className="text-xl font-bold outline-none sm:text-2xl"
        >
          Customer reviews
        </h2>
        {!ownReview && !writing && (
          <button
            type="button"
            className="btn-secondary"
            onClick={() => setWriting(true)}
          >
            Write a review
          </button>
        )}
      </div>
      {writing && (
        <ReviewForm
          review={ownReview}
          onSave={(review) => {
            saveReview(product.id, review);
            toast('Your review is saved in this browser');
            close();
          }}
          onCancel={close}
        />
      )}
      {product.reviews.length === 0 && !ownReview ? (
        <p className="text-zinc-600 dark:text-zinc-400">No reviews yet.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-3">
          {ownReview && !writing && (
            <li className="card space-y-2 p-5 ring-2 ring-brand-500 dark:ring-brand-500">
              <p className="text-sm font-semibold text-brand-700 dark:text-brand-400">
                Your review
              </p>
              <ReviewText review={ownReview} />
              <p className="flex gap-4 text-sm">
                <button
                  type="button"
                  className="link cursor-pointer"
                  onClick={() => setWriting(true)}
                >
                  Edit
                </button>
                <button
                  type="button"
                  className="link cursor-pointer"
                  onClick={() => {
                    deleteReview(product.id);
                    toast('Your review is deleted', {
                      label: 'Undo',
                      onClick: () => saveReview(product.id, ownReview),
                    });
                    close();
                  }}
                >
                  Delete
                </button>
              </p>
            </li>
          )}
          {product.reviews.map((review) => (
            <li
              key={`${review.reviewerName}-${review.date}-${review.comment}`}
              className="card space-y-2 p-5"
            >
              <ReviewText review={review} />
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
