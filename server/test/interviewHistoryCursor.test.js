import test from 'node:test';
import assert from 'node:assert/strict';
import { decodeHistoryCursor, encodeHistoryCursor } from '../utils/interviewHistoryCursor.js';

test('history cursor round-trips timestamp and session id', () => {
  const cursor = encodeHistoryCursor({ id: 42, createdAt: new Date('2026-12-30T04:05:06.123Z') });
  assert.deepEqual(decodeHistoryCursor(cursor), { createdAt: new Date('2026-12-30T04:05:06.123Z'), id: 42 });
});

test('history cursor rejects malformed, oversized and invalid values', () => {
  assert.equal(decodeHistoryCursor('not-json'), null);
  assert.equal(decodeHistoryCursor('x'.repeat(300)), null);
  assert.equal(decodeHistoryCursor(Buffer.from(JSON.stringify({ createdAt: 'bad', id: 1 })).toString('base64url')), null);
  assert.equal(decodeHistoryCursor(Buffer.from(JSON.stringify({ createdAt: new Date().toISOString(), id: 0 })).toString('base64url')), null);
});
