import test from 'node:test';
import assert from 'node:assert/strict';
import { getAllowedOrigins, requireTrustedOrigin } from '../middleware/csrfProtection.js';

const request = (method, origin) => ({ method, get: (name) => name.toLowerCase() === 'origin' ? origin : undefined });
const response = () => ({ status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } });

test('normalizes the configured frontend allowlist', () => {
  const previous = process.env.FRONTEND_URL;
  process.env.FRONTEND_URL = 'https://studio.example/,http://localhost:5173/path';
  try { assert.deepEqual(getAllowedOrigins(), ['https://studio.example', 'http://localhost:5173']); }
  finally { if (previous === undefined) delete process.env.FRONTEND_URL; else process.env.FRONTEND_URL = previous; }
});

test('requires an allowlisted Origin for API mutations', () => {
  const previous = process.env.FRONTEND_URL;
  process.env.FRONTEND_URL = 'https://studio.example';
  try {
    let nextCalled = false;
    const accepted = response();
    requireTrustedOrigin(request('POST', 'https://studio.example'), accepted, () => { nextCalled = true; });
    assert.equal(nextCalled, true);
    const rejected = response();
    requireTrustedOrigin(request('DELETE', null), rejected, () => assert.fail('untrusted request passed'));
    assert.equal(rejected.code, 403);
  } finally { if (previous === undefined) delete process.env.FRONTEND_URL; else process.env.FRONTEND_URL = previous; }
});

test('does not require Origin on safe GET requests', () => {
  let nextCalled = false;
  requireTrustedOrigin(request('GET', null), response(), () => { nextCalled = true; });
  assert.equal(nextCalled, true);
});
