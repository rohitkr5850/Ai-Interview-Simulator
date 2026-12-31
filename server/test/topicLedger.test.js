import test from 'node:test';
import assert from 'node:assert/strict';
import { deriveTopicLabel, markTopicAnswered, markTopicsEvaluated } from '../utils/topicLedger.js';

test('derives a stable topic label from common interview areas', () => {
  assert.equal(deriveTopicLabel('How do you handle a database transaction and deadlock?'), 'Database transactions');
  assert.equal(deriveTopicLabel('A custom question without a known tag?', 'Cache invalidation'), 'Cache invalidation');
});

test('tracks asked, answered and evaluated status without storing the answer text', () => {
  const startedAt = new Date('2026-12-30T00:00:00.000Z');
  const ledger = [{ questionNumber: 1, label: 'API design', state: 'asked', askedAt: startedAt }];
  const answered = markTopicAnswered(ledger, 1, 'A reasonably complete answer');
  assert.equal(answered[0].state, 'answered');
  assert.equal(answered[0].answerLength, 28);
  assert.equal('answer' in answered[0], false);
  assert.equal(markTopicsEvaluated(answered, [{ questionNumber: 1, score: 76 }])[0].score, 76);
});
