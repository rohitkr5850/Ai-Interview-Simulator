export const PROMPT_VERSIONS = Object.freeze({
  interview: '2026-12-30.2',
  evaluation: '2026-12-30.2',
});

export const estimatePromptTokens = (text) => Math.ceil(String(text || '').length / 3);
export const AI_PROMPT_TOKEN_BUDGET = 42_000;
