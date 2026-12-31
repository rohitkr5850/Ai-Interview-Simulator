import { extractKnownSkills } from '../../shared/resumeSkills.js';

const sectionPatterns = [
  ['Experience', /^(?:(?:work\s+)?experience|employment|professional\s+history)\b/i],
  ['Education', /^(?:education|academic\s+background)\b/i],
  ['Projects', /^(?:selected\s+)?projects?\b/i],
  ['Skills', /^(?:(?:technical\s+)?skills|technologies|tech\s+stack)\b/i],
  ['Certifications', /^(?:certifications?|licenses?)\b/i],
  ['Achievements', /^(?:achievements?|awards?|accomplishments?)\b/i],
];

export const buildResumeInsights = (text) => {
  const normalized = String(text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
  const lower = normalized.toLowerCase();
  const lines = normalized.split('\n').map((line) => line.trim()).filter(Boolean);
  const skills = extractKnownSkills(normalized);
  const sectionLabels = sectionPatterns
    .filter(([, pattern]) => lines.some((line) => pattern.test(line)))
    .map(([label]) => label);
  const suggestions = [];
  if (!sectionLabels.includes('Projects')) suggestions.push('Add a separate projects section with your role, decisions and measurable result.');
  if (!sectionLabels.includes('Experience')) suggestions.push('Make work experience easy to scan with clear role dates and outcomes.');
  if (!sectionLabels.includes('Skills')) suggestions.push('Add a concise skills section that matches the roles you are targeting.');
  if (!/(?:\b\d+\s?%|\$\s?\d|\b\d+x\b|\b\d{2,}\+?\s?(?:users|requests|customers|services|teams|ms|seconds)\b)/i.test(lower)) {
    suggestions.push('Add measurable outcomes where you can, such as latency reduced, users served or time saved.');
  }
  if (suggestions.length === 0) suggestions.push('Your main resume sections are present. Keep each bullet focused on your action and its outcome.');
  return { skills, sectionLabels, suggestions };
};

export const toResumeSummary = (resume) => ({
  id: resume.id,
  fileName: resume.fileName,
  fileType: resume.fileType,
  skills: Array.isArray(resume.skills) ? resume.skills : [],
  sectionLabels: Array.isArray(resume.sectionLabels) ? resume.sectionLabels : [],
  suggestions: Array.isArray(resume.suggestions) ? resume.suggestions : [],
  createdAt: resume.createdAt,
});

export const buildResumeOpeningQuestion = (role, interviewType, skills) => {
  const selectedSkills = (Array.isArray(skills) ? skills : []).slice(0, 3);
  if (!selectedSkills.length) return null;
  const skillText = selectedSkills.join(', ');
  if (interviewType === 'HR' || interviewType === 'Behavioral') {
    return `Your resume lists experience with ${skillText}. Tell me about a time you used one of these skills to solve a difficult problem, and what you learned from the experience.`;
  }
  if (interviewType === 'System Design') {
    return `Your resume lists ${skillText}. Choose a project where you used one of these technologies and walk me through its architecture, scale, and the trade-off you would revisit today.`;
  }
  return `Your resume lists ${skillText}. For a ${role} role, walk me through a project where you used one of these technologies, one important decision you made, and how you handled a challenge.`;
};
