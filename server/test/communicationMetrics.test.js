import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeCommunication } from '../../shared/communicationMetrics.js';

test('counts transcript words, common fillers and immediate repeated words without scoring quality', () => {
  const result = analyzeCommunication('Um, I built it it and improved the result.', { interviewType: 'Technical' });
  assert.equal(result.fillerCount, 1);
  assert.equal(result.repeatedWordCount, 1);
  assert.equal(result.speakingSeconds, null);
  assert.equal(result.estimatedWordsPerMinute, null);
  assert.equal(result.structureSignals, null);
});

test('estimates speech pace only from usable speech activity timing and exposes behavioral cues', () => {
  const result = analyzeCommunication('The situation was urgent. My task was to help. I built a safer flow. The result improved.', {
    interviewType: 'Behavioral',
    speechDurationSeconds: 60,
  });
  assert.equal(result.speakingSeconds, 60);
  assert.equal(result.estimatedWordsPerMinute, result.wordCount);
  assert.deepEqual(result.structureSignals, { situation: true, task: true, action: true, result: true });
});

test('does not report speech pace when activity timing is too short or out of bounds', () => {
  assert.equal(analyzeCommunication('Some words here.', { speechDurationSeconds: 2 }).estimatedWordsPerMinute, null);
  assert.equal(analyzeCommunication('Some words here.', { speechDurationSeconds: 3601 }).speakingSeconds, null);
});
