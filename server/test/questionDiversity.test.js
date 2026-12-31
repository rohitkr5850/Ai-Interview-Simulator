import test from 'node:test';
import assert from 'node:assert/strict';
import { isDuplicateQuestion, selectDistinctQuestion } from '../services/ai/questionDiversity.js';

test('detects an exact and near duplicate while allowing a distinct question', () => {
  const previous = ['How do you design a reliable notification system for a growing product?'];
  assert.equal(isDuplicateQuestion('How would you design a reliable notification system for a new product?', previous), true);
  assert.equal(isDuplicateQuestion('How do you measure database transaction contention?', previous), false);
});

test('selects the first distinct candidate', () => {
  const previous = ['Explain database indexes and query plans.'];
  assert.equal(selectDistinctQuestion(['Explain database indexes and query plans.', 'How would you trace a slow API request?'], previous), 'How would you trace a slow API request?');
});
