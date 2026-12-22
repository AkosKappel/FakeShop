import type { Review } from './api';
import { createLocalStore, useStore } from './store';

/** The visitor's own reviews by product id, one per product. */
const reviewsStore = createLocalStore<Record<number, Review>>(
  'fakeshop:reviews',
  {}
);

export function useOwnReview(productId: number): Review | undefined {
  return useStore(reviewsStore)[productId];
}

export function saveReview(productId: number, review: Review) {
  reviewsStore.set((reviews) => ({ ...reviews, [productId]: review }));
}

export function deleteReview(productId: number) {
  reviewsStore.set((reviews) => {
    const others = { ...reviews };
    delete others[productId];
    return others;
  });
}
