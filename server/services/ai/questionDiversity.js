const ignoredWords = new Set(['about', 'after', 'also', 'answer', 'approach', 'could', 'describe', 'explain', 'from', 'have', 'interview', 'question', 'should', 'tell', 'that', 'their', 'there', 'these', 'this', 'through', 'when', 'what', 'with', 'would', 'your']);

const terms = (value) => new Set(String(value || '').toLowerCase().match(/[a-z0-9+#.]+/g)?.filter((word) => word.length > 2 && !ignoredWords.has(word)) || []);

export const isDuplicateQuestion = (candidate, previousQuestions, threshold = 0.78) => {
  const candidateTerms = terms(candidate);
  if (!candidateTerms.size) return false;
  return (Array.isArray(previousQuestions) ? previousQuestions : []).some((previous) => {
    const previousTerms = terms(previous);
    if (!previousTerms.size) return false;
    const intersection = [...candidateTerms].filter((word) => previousTerms.has(word)).length;
    const union = new Set([...candidateTerms, ...previousTerms]).size;
    return intersection / union >= threshold;
  });
};

export const selectDistinctQuestion = (candidates, previousQuestions) => {
  const options = Array.isArray(candidates) ? candidates : [];
  return options.find((candidate) => !isDuplicateQuestion(candidate, previousQuestions)) || options[0] || '';
};
