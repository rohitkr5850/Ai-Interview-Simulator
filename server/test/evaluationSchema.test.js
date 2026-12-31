import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizeEvaluation, parseEvaluationJson, scoreAnswerRubric, scoreSystemDesignRubric } from '../services/ai/evaluationSchema.js';
import { AI_PROMPT_TOKEN_BUDGET, estimatePromptTokens } from '../services/ai/promptVersions.js';

test('normalizes a structured evaluator result into bounded feedback fields', () => {
  const result = normalizeEvaluation({
    overallScore: 125,
    strengths: ['Clear reasoning', 5, 'x'.repeat(500)],
    questionBreakdown: [{ questionNumber: '2', score: -1, feedback: 'Specific note', evidence: 'Evidence', improvedAnswer: 'Example' }],
    codingRubric: { correctness: 80, complexity: 110 },
  });
  assert.equal(result.overallScore, 100);
  assert.deepEqual(result.strengths.slice(0, 2), ['Clear reasoning', '5']);
  assert.equal(result.questionBreakdown[0].questionNumber, 2);
  assert.equal(result.questionBreakdown[0].score, 0);
  assert.equal(result.questionBreakdown[0].evidence, 'Evidence');
  assert.equal(result.codingRubric.correctness, 80);
  assert.equal(result.codingRubric.complexity, 100);
});

test('parses JSON fenced or plain and rejects a missing score', () => {
  assert.equal(parseEvaluationJson('```json\n{"overallScore":72}\n```').overallScore, 72);
  assert.throws(() => parseEvaluationJson('{"strengths":[]}'), /expected schema/);
  assert.throws(() => parseEvaluationJson('not json'), SyntaxError);
  assert.throws(() => normalizeEvaluation({ overallScore: null }), /expected schema/);
});

test('uses an explicit conservative prompt token estimate and budget', () => {
  assert.equal(estimatePromptTokens('a'.repeat(3_000)), 1_000);
  assert.ok(AI_PROMPT_TOKEN_BUDGET > 0);
});

test('normalizes bounded System Design dimensions with evidence and gaps', () => {
  const result = normalizeEvaluation({
    overallScore: 74,
    systemDesignRubric: {
      scalability: { score: 88, evidence: 'Added a cache before the read store.', gap: 'No partition key.' },
      security: { score: 140, evidence: 'x'.repeat(1300), gap: 'Missing auth boundaries.' },
    },
  });
  assert.equal(result.systemDesignRubric.scalability.score, 88);
  assert.equal(result.systemDesignRubric.scalability.evidence, 'Added a cache before the read store.');
  assert.equal(result.systemDesignRubric.security.score, 100);
  assert.equal(result.systemDesignRubric.security.evidence.length, 1200);
  assert.equal(result.systemDesignRubric.faultTolerance.score, null);
});

test('uses weighted rubric dimensions for question and System Design totals', () => {
  const technical = { technicalAccuracy: 100, relevance: 100, conceptualUnderstanding: 100, problemSolving: 100, communicationClarity: 0, depth: 0, practicalUnderstanding: 0, structure: 0, completeness: 0 };
  assert.equal(scoreAnswerRubric(technical, 'Technical'), 59);
  assert.equal(scoreAnswerRubric({ ...technical, technicalAccuracy: null }, 'HR'), 46);
  const fullDesignRubric = Object.fromEntries(['scalability', 'availability', 'reliability', 'dataConsistency', 'security', 'faultTolerance', 'performance', 'tradeoffs'].map((key) => [key, { score: 100, evidence: 'Evidence', gap: '' }]));
  assert.equal(scoreSystemDesignRubric(fullDesignRubric), 100);
  assert.equal(scoreSystemDesignRubric({ scalability: 100 }), null);
  assert.equal(scoreSystemDesignRubric({ ...fullDesignRubric, scalability: { score: null } }), null);
});
