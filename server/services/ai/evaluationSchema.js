const clampScore = (value) => Math.max(0, Math.min(100, Math.round(Number(value) || 0)));
const optionalScore = (value) => typeof value === 'number' && Number.isFinite(value) ? clampScore(value) : null;
const cleanText = (value, maxLength = 2_000) => String(value ?? '').trim().slice(0, maxLength);
const cleanList = (value) => Array.isArray(value)
  ? value.map((item) => cleanText(item, 300)).filter(Boolean).slice(0, 20)
  : [];
const ANSWER_RUBRIC_KEYS = ['technicalAccuracy', 'relevance', 'conceptualUnderstanding', 'problemSolving', 'communicationClarity', 'depth', 'practicalUnderstanding', 'structure', 'completeness'];
const ANSWER_RUBRIC_WEIGHTS = {
  Technical: { technicalAccuracy: 20, relevance: 12, conceptualUnderstanding: 12, problemSolving: 15, communicationClarity: 10, depth: 10, practicalUnderstanding: 10, structure: 6, completeness: 5 },
  Mixed: { technicalAccuracy: 20, relevance: 12, conceptualUnderstanding: 12, problemSolving: 15, communicationClarity: 10, depth: 10, practicalUnderstanding: 10, structure: 6, completeness: 5 },
  HR: { relevance: 18, conceptualUnderstanding: 10, problemSolving: 18, communicationClarity: 20, depth: 10, practicalUnderstanding: 8, structure: 8, completeness: 8 },
  Behavioral: { relevance: 18, conceptualUnderstanding: 10, problemSolving: 18, communicationClarity: 20, depth: 10, practicalUnderstanding: 8, structure: 8, completeness: 8 },
};
const SYSTEM_DESIGN_WEIGHTS = { scalability: 16, availability: 12, reliability: 12, dataConsistency: 10, security: 12, faultTolerance: 12, performance: 10, tradeoffs: 16 };
const weightedScore = (rubric, weights) => {
  if (!rubric || typeof rubric !== 'object') return null;
  const entries = Object.entries(weights);
  if (entries.some(([key]) => typeof rubric[key] !== 'number' || !Number.isFinite(rubric[key]))) return null;
  const totalWeight = entries.reduce((sum, [, weight]) => sum + weight, 0);
  return Math.round(entries.reduce((sum, [key, weight]) => sum + Number(rubric[key]) * weight, 0) / totalWeight);
};
export const scoreAnswerRubric = (rubric, interviewType) => weightedScore(rubric, ANSWER_RUBRIC_WEIGHTS[interviewType] || ANSWER_RUBRIC_WEIGHTS.Technical);
export const scoreSystemDesignRubric = (rubric) => weightedScore(
  rubric && Object.fromEntries(Object.keys(SYSTEM_DESIGN_WEIGHTS).map((key) => [key, rubric[key]?.score])),
  SYSTEM_DESIGN_WEIGHTS,
);

export const normalizeEvaluation = (value) => {
  if (!value || typeof value !== 'object' || Array.isArray(value) || typeof value.overallScore !== 'number' || !Number.isFinite(value.overallScore)) {
    throw new Error('AI evaluation did not match the expected schema.');
  }

  const questionBreakdown = (Array.isArray(value.questionBreakdown) ? value.questionBreakdown : [])
    .slice(0, 20)
    .filter((item) => item && typeof item === 'object' && Number.isSafeInteger(Number(item.questionNumber)) && Number(item.questionNumber) > 0)
    .map((item) => ({
      questionNumber: Number(item.questionNumber),
      ...(item.title ? { title: cleanText(item.title, 300) } : {}),
      score: clampScore(item.score),
      feedback: cleanText(item.feedback, 2_000),
      evidence: cleanText(item.evidence, 1_200),
      gap: cleanText(item.gap, 1_200),
      improvedAnswer: cleanText(item.improvedAnswer, 3_000),
      practiceDrill: cleanText(item.practiceDrill, 1_000),
      ...(item.expectedComplexity ? { expectedComplexity: cleanText(item.expectedComplexity, 200) } : {}),
      ...(item.answerRubric && typeof item.answerRubric === 'object' && !Array.isArray(item.answerRubric) ? { answerRubric: Object.fromEntries(ANSWER_RUBRIC_KEYS.map((key) => [key, optionalScore(item.answerRubric[key])])) } : {}),
    }));

  const rubric = value.codingRubric && typeof value.codingRubric === 'object' ? value.codingRubric : null;
  const systemDesignRubric = value.systemDesignRubric && typeof value.systemDesignRubric === 'object' && !Array.isArray(value.systemDesignRubric)
    ? Object.fromEntries(['scalability', 'availability', 'reliability', 'dataConsistency', 'security', 'faultTolerance', 'performance', 'tradeoffs'].map((key) => {
      const dimension = value.systemDesignRubric[key] && typeof value.systemDesignRubric[key] === 'object' ? value.systemDesignRubric[key] : {};
      return [key, { score: optionalScore(dimension.score), evidence: cleanText(dimension.evidence, 1_200), gap: cleanText(dimension.gap, 1_200) }];
    }))
    : null;
  return {
    overallScore: clampScore(value.overallScore),
    strengths: cleanList(value.strengths),
    weaknesses: cleanList(value.weaknesses),
    missedTopics: cleanList(value.missedTopics),
    suggestions: cleanList(value.suggestions),
    roleSpecificFeedback: cleanText(value.roleSpecificFeedback, 2_000),
    detailedEvaluation: cleanText(value.detailedEvaluation, 4_000),
    questionBreakdown,
    ...(rubric ? { codingRubric: Object.fromEntries(['correctness', 'complexity', 'edgeCases', 'explanation'].map((key) => [key, clampScore(rubric[key])])) } : {}),
    ...(systemDesignRubric ? { systemDesignRubric } : {}),
  };
};

export const parseEvaluationJson = (text) => {
  const normalized = String(text || '').trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/, '');
  return normalizeEvaluation(JSON.parse(normalized));
};
