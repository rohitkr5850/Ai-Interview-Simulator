export const inspectSubmission = ({ answers, submissionId, answer, code = '', language = 'javascript', diagram = null, communicationMetrics = null, now = Date.now(), leaseMs = 60_000 }) => {
  const prior = (Array.isArray(answers) ? answers : []).find((item) => item.submissionId === submissionId);
  if (!prior) return { kind: 'new' };
  if (prior.answer !== answer || (prior.code || '') !== code || (prior.language || 'javascript') !== language || JSON.stringify(prior.diagram || null) !== JSON.stringify(diagram || null) || JSON.stringify(prior.communicationMetrics || null) !== JSON.stringify(communicationMetrics || null)) return { kind: 'mismatch' };
  if (prior.responseSnapshot) return { kind: 'replay', response: prior.responseSnapshot };
  const startedAt = prior.processingStartedAt ? new Date(prior.processingStartedAt).getTime() : NaN;
  if (Number.isFinite(startedAt) && now - startedAt < leaseMs) return { kind: 'processing' };
  return { kind: 'retry', prior };
};
