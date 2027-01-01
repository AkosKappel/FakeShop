// @vitest-environment jsdom

import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PageScriptError, loadPageScript, reloadOnce } from './pageScript';

const missing = () => Promise.reject(new TypeError('Failed to fetch'));

describe('a page script that is missing', () => {
  beforeEach(() => sessionStorage.clear());

  it('is told apart from other errors', async () => {
    await expect(loadPageScript(missing)).rejects.toThrow(PageScriptError);
  });

  it('reloads the page once, until a page script loads again', async () => {
    const reload = vi.fn();
    reloadOnce(reload);
    reloadOnce(reload);
    expect(reload).toHaveBeenCalledTimes(1);

    await loadPageScript(() => Promise.resolve('page'));
    reloadOnce(reload);
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it('does not reload offline', () => {
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    const reload = vi.fn();
    reloadOnce(reload);
    expect(reload).not.toHaveBeenCalled();
    online.mockRestore();
  });
});
