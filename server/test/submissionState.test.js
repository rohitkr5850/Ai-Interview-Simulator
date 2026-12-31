import test from 'node:test';
import assert from 'node:assert/strict';
import { inspectSubmission } from '../utils/submissionState.js';

const base = { submissionId: 'request-1234', answer: 'A clear answer', code: '', language: 'javascript' };

test('recognizes a new submission', () => {
  assert.deepEqual(inspectSubmission({ answers: [], ...base }), { kind: 'new' });
});

test('replays the saved response for a duplicate submission', () => {
  const response = { success: true, completed: false };
  assert.deepEqual(inspectSubmission({ answers: [{ ...base, responseSnapshot: response }], ...base }), { kind: 'replay', response });
});

test('reports an active duplicate as processing and allows retry after lease expiry', () => {
  const active = { ...base, processingStartedAt: new Date(10_000) };
  assert.equal(inspectSubmission({ answers: [active], ...base, now: 15_000 }).kind, 'processing');
  assert.equal(inspectSubmission({ answers: [active], ...base, now: 80_000 }).kind, 'retry');
});

test('rejects reusing an id for changed answer content', () => {
  assert.equal(inspectSubmission({ answers: [base], ...base, answer: 'Changed answer' }).kind, 'mismatch');
});
