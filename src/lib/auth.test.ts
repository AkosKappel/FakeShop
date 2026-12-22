// @vitest-environment jsdom

import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import {
  refreshSession,
  sameSitePath,
  sessionStore,
  type Session,
} from './auth';

const session: Session = {
  accessToken: 'token',
  user: {
    id: 1,
    username: 'emilys',
    firstName: 'Emily',
    lastName: 'Johnson',
    email: 'emily@example.com',
    image: '',
    address: { address: '', city: '', postalCode: '', country: '' },
  },
};

const answer = (fetch: () => Promise<Response>) =>
  vi.stubGlobal('fetch', vi.fn(fetch));

beforeEach(() => sessionStore.set(session));
afterEach(() => vi.unstubAllGlobals());

it('signs out when the token has expired', async () => {
  answer(async () => new Response('{}', { status: 401 }));
  expect(await refreshSession()).toBeNull();
  expect(sessionStore.get()).toBeNull();
});

it('keeps the session when the API fails or does not answer', async () => {
  answer(async () => new Response('{}', { status: 503 }));
  expect(await refreshSession()).toEqual(session);
  answer(() => Promise.reject(new DOMException('Timed out', 'TimeoutError')));
  expect(await refreshSession()).toEqual(session);
  expect(sessionStore.get()).toEqual(session);
});

it('returns only to pages of the shop after signing in', () => {
  expect(sameSitePath('/checkout?step=2#pay')).toBe('/checkout?step=2#pay');
  for (const path of [
    null,
    'checkout',
    'https://evil.example/',
    '//evil.example/',
    '/\\evil.example/',
    '/\t/evil.example/',
    '/.//evil.example/',
    '//[',
  ]) {
    expect(sameSitePath(path)).toBeNull();
  }
});
