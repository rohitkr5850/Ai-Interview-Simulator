import test from 'node:test';
import assert from 'node:assert/strict';
import { authCookieNames, authCookieOptions, clearAuthCookies, readAuthCookie, setAuthCookies } from '../config/authCookies.js';

test('uses secure HttpOnly cookies for cross-origin production deployments', () => {
  const previous = { node: process.env.NODE_ENV, sameSite: process.env.AUTH_COOKIE_SAME_SITE };
  process.env.NODE_ENV = 'production';
  process.env.AUTH_COOKIE_SAME_SITE = 'none';
  try {
    const options = authCookieOptions(900_000);
    assert.equal(options.httpOnly, true);
    assert.equal(options.secure, true);
    assert.equal(options.sameSite, 'none');
    assert.equal(options.path, '/');
  } finally {
    if (previous.node === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous.node;
    if (previous.sameSite === undefined) delete process.env.AUTH_COOKIE_SAME_SITE; else process.env.AUTH_COOKIE_SAME_SITE = previous.sameSite;
  }
});

test('uses local-development cookie defaults and writes/clears both cookies', () => {
  const previous = { node: process.env.NODE_ENV, sameSite: process.env.AUTH_COOKIE_SAME_SITE };
  process.env.NODE_ENV = 'development';
  delete process.env.AUTH_COOKIE_SAME_SITE;
  try {
    assert.equal(authCookieOptions(1000).sameSite, 'lax');
    const written = [];
    const cleared = [];
    const response = { cookie: (...args) => written.push(args), clearCookie: (...args) => cleared.push(args) };
    setAuthCookies(response, { accessToken: 'access-value', refreshToken: 'refresh-value' });
    clearAuthCookies(response);
    assert.deepEqual(written.map(([name]) => name), [authCookieNames.access, authCookieNames.refresh]);
    assert.deepEqual(cleared.map(([name]) => name), [authCookieNames.access, authCookieNames.refresh]);
  } finally {
    if (previous.node === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous.node;
    if (previous.sameSite === undefined) delete process.env.AUTH_COOKIE_SAME_SITE; else process.env.AUTH_COOKIE_SAME_SITE = previous.sameSite;
  }
});

test('reads only the requested cookie and safely handles malformed encoding', () => {
  assert.equal(readAuthCookie({ headers: { cookie: 'other=1; studio_refresh=abc%2Fdef' } }, 'studio_refresh'), 'abc/def');
  assert.equal(readAuthCookie({ headers: { cookie: 'studio_refresh=%E0%A4%A' } }, 'studio_refresh'), null);
});
