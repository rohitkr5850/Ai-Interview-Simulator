const topicPatterns = [
  ['React state management', /\b(context|redux|state management|usestate|zustand)\b/i],
  ['React rendering and performance', /\b(render|reconciliation|virtual dom|memoization|usememo|usecallback)\b/i],
  ['API design', /\b(api|rest|graphql|endpoint|request|response)\b/i],
  ['Database transactions', /\b(transaction|isolation|deadlock|atomicity)\b/i],
  ['Database indexing and queries', /\b(index|query plan|sql|database|join|schema)\b/i],
  ['Caching', /\b(cache|redis|invalidation|ttl)\b/i],
  ['Authentication and authorization', /\b(authentication|authorization|jwt|oauth|permission|session)\b/i],
  ['Data structures and algorithms', /\b(array|tree|graph|heap|hash map|algorithm|complexity|sorting|searching)\b/i],
  ['Concurrency and asynchronous work', /\b(concurrency|parallel|async|race condition|thread|queue|event loop)\b/i],
  ['System reliability', /\b(reliability|availability|failure|resilien|retry|recovery|observability)\b/i],
  ['Scalability and system design', /\b(scale|scalability|architecture|distributed|throughput|bottleneck|shard)\b/i],
  ['Security', /\b(security|csrf|xss|injection|encryption|privacy|threat)\b/i],
  ['Testing and quality', /\b(test|coverage|unit|integration|regression|quality)\b/i],
  ['Performance', /\b(performance|latency|optimiz|slow|profil|memory)\b/i],
  ['Leadership and collaboration', /\b(lead|team|conflict|mentor|collaborat|stakeholder|feedback)\b/i],
];

export const deriveTopicLabel = (question, focusArea = '') => {
  const text = String(question || '').replace(/\s+/g, ' ').trim();
  const match = topicPatterns.find(([, pattern]) => pattern.test(text));
  if (match) return match[0];
  const focus = String(focusArea || '').trim();
  if (focus) return focus.slice(0, 120);
  return text.split(/[.!?]/, 1)[0].slice(0, 100) || 'General interview skills';
};

export const markTopicAnswered = (ledger, questionNumber, answer, submittedAt = new Date()) => (Array.isArray(ledger) ? ledger : []).map((item) => Number(item.questionNumber) === Number(questionNumber)
  ? { ...item, state: 'answered', answeredAt: submittedAt, answerLength: String(answer || '').length }
  : item);

export const markTopicsEvaluated = (ledger, breakdown = []) => {
  const scores = new Map((Array.isArray(breakdown) ? breakdown : []).map((item) => [Number(item.questionNumber), Number(item.score)]));
  return (Array.isArray(ledger) ? ledger : []).map((item) => scores.has(Number(item.questionNumber))
    ? { ...item, state: 'evaluated', score: Math.max(0, Math.min(100, Math.round(scores.get(Number(item.questionNumber)) || 0))) }
    : item);
};
