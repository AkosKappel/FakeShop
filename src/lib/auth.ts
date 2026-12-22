import { API_URL, TIMEOUT } from './api';
import { createLocalStore, useStore } from './store';

const SESSION_MINUTES = 60;

/** Published by DummyJSON for demos: https://dummyjson.com/docs/auth */
export const DEMO_ACCOUNT = { username: 'emilys', password: 'emilyspass' };

export interface User {
  id: number;
  username: string;
  firstName: string;
  lastName: string;
  email: string;
  image: string;
  address: {
    address: string;
    city: string;
    postalCode: string;
    country: string;
  };
}

export interface Session {
  accessToken: string;
  user: User;
}

// A real shop would keep the token in an httpOnly cookie set by its own
// server; a static site can only keep it in the browser.
export const sessionStore = createLocalStore<Session | null>(
  'fakeshop:session',
  null
);

export function useSession() {
  return useStore(sessionStore);
}

const SIGN_IN_FAILED = 'Signing in failed, please try again';

export class AuthError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'AuthError';
    this.status = status;
  }
}

/** Keeps only what the shop shows; /auth/me also returns sensitive demo data. */
function toUser(data: User): User {
  const { id, username, firstName, lastName, email, image, address } = data;
  return {
    id,
    username,
    firstName,
    lastName,
    email,
    image,
    address: {
      address: address.address,
      city: address.city,
      postalCode: address.postalCode,
      country: address.country,
    },
  };
}

async function fetchMe(accessToken: string): Promise<User> {
  const response = await fetch(`${API_URL}/auth/me`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok) {
    throw new AuthError(response.status, SIGN_IN_FAILED);
  }
  return toUser(await response.json());
}

export async function signIn(username: string, password: string) {
  const response = await fetch(`${API_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username,
      password,
      expiresInMins: SESSION_MINUTES,
    }),
    signal: AbortSignal.timeout(TIMEOUT),
  });
  if (!response.ok) {
    throw new AuthError(
      response.status,
      response.status === 400 ? 'Wrong username or password' : SIGN_IN_FAILED
    );
  }
  const { accessToken } = (await response.json()) as { accessToken: string };
  const user = await fetchMe(accessToken);
  sessionStore.set({ accessToken, user });
  return user;
}

export function signOut() {
  sessionStore.set(null);
}

/** Checks the stored token with the API and signs out when it has expired. */
export async function refreshSession(): Promise<Session | null> {
  const session = sessionStore.get();
  if (!session) return null;
  try {
    const user = await fetchMe(session.accessToken);
    const fresh = { ...session, user };
    sessionStore.set(fresh);
    return fresh;
  } catch (error) {
    if (error instanceof AuthError && error.status === 401) {
      signOut();
      return null;
    }
    // Offline, or the API is down or slow: keep the session and show what we have.
    return session;
  }
}

/**
 * The path to open after signing in, or null when it could leave the shop.
 * Browsers read "/\host" and "/<tab>/host" as "//host", so the parsed URL is
 * checked instead of the text.
 */
export function sameSitePath(path: string | null): string | null {
  if (!path?.startsWith('/') || !URL.canParse(path, location.origin)) {
    return null;
  }
  const url = new URL(path, location.origin);
  if (url.origin !== location.origin || url.pathname.startsWith('//')) {
    return null;
  }
  return url.pathname + url.search + url.hash;
}
