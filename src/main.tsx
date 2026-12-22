import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { RouterProvider } from 'react-router/dom';
import { polyfillCountryFlagEmojis } from 'country-flag-emoji-polyfill';
import flagFontUrl from 'country-flag-emoji-polyfill/dist/TwemojiCountryFlags.woff2?url';

import './index.css';
import { router } from './router';

// The 2024 version kept the whole checkout form, card number included, in
// localStorage. Remove it (and the old cart format) from returning browsers.
try {
  for (const key of ['checkoutFormData', 'cart']) {
    localStorage.removeItem(key);
  }
} catch {
  // Storage is blocked, so there is nothing to remove.
}

// Windows has no flag emoji; this loads a small self-hosted flag font there only.
polyfillCountryFlagEmojis('Twemoji Country Flags', flagFontUrl);

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`)
      .catch((error) => console.warn('Offline support is off', error));
  });
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <RouterProvider router={router} />
  </StrictMode>
);
