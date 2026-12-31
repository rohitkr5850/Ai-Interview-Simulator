const wordTokens = (text) => String(text || '').toLocaleLowerCase().match(/[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)?/gu) || [];
const fillerWords = new Set(['um', 'umm', 'uh', 'uhh', 'erm', 'hmm', 'basically', 'actually', 'literally', 'matlab', 'yaani']);
const roundOne = (value) => Math.round(value * 10) / 10;

export const analyzeCommunication = (text, { speechDurationSeconds = null, interviewType = 'Technical' } = {}) => {
  const words = wordTokens(text);
  const fillerCount = words.reduce((count, word) => count + Number(fillerWords.has(word)), 0);
  let repeatedWordCount = 0;
  for (let index = 1; index < words.length; index += 1) {
    if (words[index] === words[index - 1]) repeatedWordCount += 1;
  }
  const duration = Number(speechDurationSeconds);
  const speakingSeconds = Number.isFinite(duration) && duration >= 5 && duration <= 3600 ? Math.round(duration) : null;
  const estimatedWordsPerMinute = speakingSeconds ? Math.round(words.length / (speakingSeconds / 60)) : null;
  const isBehavioral = ['HR', 'Behavioral', 'Mixed'].includes(interviewType);
  const has = (pattern) => pattern.test(String(text || ''));
  const structureSignals = isBehavioral ? {
    situation: has(/\b(situation|context|when i|when we|there was|once|jab|ek baar)\b/i),
    task: has(/\b(task|goal|responsible|responsibility|needed to|had to|challenge|zimmedari|lakshya)\b/i),
    action: has(/\b(i (built|created|led|changed|decided|implemented|helped|worked|did)|we (built|created|led|changed|decided|implemented|did)|maine|humne|kiya|kare)\b/i),
    result: has(/\b(result|outcome|improved|reduced|increased|achieved|learned|as a result|nateeja|natija|sudhaar)\b/i),
  } : null;
  return {
    wordCount: words.length,
    fillerCount,
    fillersPer100Words: words.length ? roundOne((fillerCount / words.length) * 100) : 0,
    repeatedWordCount,
    speakingSeconds,
    estimatedWordsPerMinute,
    structureSignals,
  };
};
