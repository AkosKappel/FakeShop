const RELOADED_KEY = 'fakeshop:reloaded';

/** The script of a page that loads on demand did not arrive. */
export class PageScriptError extends Error {}

export async function loadPageScript<T>(load: () => Promise<T>): Promise<T> {
  let page: T;
  try {
    page = await load();
  } catch (cause) {
    throw new PageScriptError('The script of this page did not load', {
      cause,
    });
  }
  try {
    sessionStorage.removeItem(RELOADED_KEY);
  } catch {
    // Storage is blocked, so nothing was remembered either.
  }
  return page;
}

/**
 * A tab opened before a deploy asks for scripts that are gone; a reload brings
 * the new build. If that did not help, a second one would only loop.
 */
export function reloadOnce(reload = () => window.location.reload()) {
  if (!navigator.onLine) return;
  try {
    if (sessionStorage.getItem(RELOADED_KEY)) return;
    sessionStorage.setItem(RELOADED_KEY, '1');
  } catch {
    // Without storage a loop could not be stopped, so leave it to "Try again".
    return;
  }
  reload();
}
