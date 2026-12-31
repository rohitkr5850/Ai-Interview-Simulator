import { fn, col, Op } from 'sequelize';
import { randomUUID } from 'node:crypto';
import InterviewSession from '../models/InterviewSession.js';
import User from '../models/User.js';
import ResumeProfile from '../models/ResumeProfile.js';
import {
  generateFirstQuestion,
  generateFollowUpQuestion,
  evaluateInterview,
} from '../services/aiService.js';
import { getCodingChallenge } from '../services/codingChallenges.js';
import { decodeHistoryCursor, encodeHistoryCursor } from '../utils/interviewHistoryCursor.js';
import { inspectSubmission } from '../utils/submissionState.js';
import { deriveTopicLabel, markTopicAnswered, markTopicsEvaluated } from '../utils/topicLedger.js';
import { PROMPT_VERSIONS } from '../services/ai/promptVersions.js';
import { buildResumeOpeningQuestion } from '../services/resumeInsights.js';
import { sanitizeArchitectureDiagram } from '../utils/architectureDiagram.js';
import { analyzeCommunication } from '../../shared/communicationMetrics.js';

const waitFor = (promise, milliseconds, label) => new Promise((resolve, reject) => {
  const timer = setTimeout(() => reject(new Error(`${label} took too long. Please try again.`)), milliseconds);
  promise.then(resolve, reject).finally(() => clearTimeout(timer));
});

const questionsForClient = (questions = []) => questions.map((item) => {
  if (!item?.codingChallenge) return item;
  const allHints = Array.isArray(item.codingChallenge.hints) ? item.codingChallenge.hints : [];
  const revealed = Math.min(allHints.length, Number(item.hintsRevealed) || 0);
  return {
    ...item,
    codingChallenge: { ...item.codingChallenge, hints: allHints.slice(0, revealed), totalHints: allHints.length },
  };
});

const sessionData = (session) => {
  const data = session.get({ plain: true });
  data.questions = questionsForClient(data.questions);
  data.answers = (Array.isArray(data.answers) ? data.answers : []).map((answer) => Object.fromEntries(
    Object.entries(answer).filter(([key]) => !['submissionId', 'processingStartedAt', 'responseSnapshot'].includes(key)),
  ));
  data.topicLedger = ensureTopicLedger(data);
  return data;
};

const ensureTopicLedger = (session) => {
  if (Array.isArray(session.topicLedger) && session.topicLedger.length) return [...session.topicLedger];
  const answers = Array.isArray(session.answers) ? session.answers : [];
  return (Array.isArray(session.questions) ? session.questions : []).map((item) => ({
    questionNumber: Number(item.questionNumber),
    label: deriveTopicLabel(item.question, session.focusArea),
    state: answers.some((answer) => Number(answer.questionNumber) === Number(item.questionNumber)) ? 'answered' : 'asked',
    askedAt: item.askedAt || null,
  }));
};

export const startInterview = async (req, res, next) => {
  try {
    const role = String(req.body.role || '').trim();
    const difficulty = String(req.body.difficulty || 'Intermediate');
    const interviewType = String(req.body.interviewType || 'Mixed');
    const totalQuestions = Number(req.body.totalQuestions ?? 7);
    const targetCompany = String(req.body.targetCompany || '').trim().slice(0, 120) || null;
    const jobDescription = String(req.body.jobDescription || '').trim().slice(0, 4000) || null;
    const focusArea = String(req.body.focusArea || '').trim().slice(0, 200) || null;
    const resumeId = Number(req.body.resumeId) || null;

    if (role.length < 2 || role.length > 100) {
      return res.status(400).json({ success: false, message: 'Enter a role between 2 and 100 characters.' });
    }
    if (!['Beginner', 'Intermediate', 'Advanced'].includes(difficulty)) {
      return res.status(400).json({ success: false, message: 'Select a valid difficulty.' });
    }
    if (!['Technical', 'HR', 'Mixed', 'Coding', 'System Design'].includes(interviewType)) {
      return res.status(400).json({ success: false, message: 'Select a valid interview type.' });
    }
    if (interviewType === 'Coding' ? ![1, 2, 3].includes(totalQuestions) : interviewType === 'System Design' ? ![1, 2].includes(totalQuestions) : ![5, 7, 10].includes(totalQuestions)) {
      const message = interviewType === 'Coding' ? 'Choose 1, 2, or 3 coding challenges.' : interviewType === 'System Design' ? 'Choose 1 or 2 design prompts.' : 'Choose 5, 7, or 10 questions.';
      return res.status(400).json({ success: false, message });
    }

    const selectedResume = resumeId ? await ResumeProfile.findOne({
      where: { id: resumeId, userId: req.user.id },
      attributes: ['id', 'skills'],
    }) : null;
    if (resumeId && !selectedResume) return res.status(404).json({ success: false, message: 'Selected resume was not found.' });

    // User-supplied company and job-description text stays in MySQL and is not
    // forwarded to the hosted AI provider until an explicit privacy design exists.
    const promptContext = focusArea ? `Focus area: ${focusArea}` : '';

    const firstChallenge = interviewType === 'Coding' ? getCodingChallenge(difficulty, focusArea, 1) : null;
    const resumeQuestion = !firstChallenge && selectedResume
      ? buildResumeOpeningQuestion(role, interviewType, selectedResume.skills)
      : null;
    const firstQuestion = firstChallenge
      ? `${firstChallenge.title}\n\n${firstChallenge.prompt}`
      : resumeQuestion || await waitFor(
        generateFirstQuestion(role, difficulty, interviewType, promptContext),
        30_000,
        'Question generation'
      );
    const askedAt = new Date();
    const session = await InterviewSession.create({
      userId: req.user.id,
      role,
      difficulty,
      interviewType,
      targetCompany,
      jobDescription,
      focusArea,
      totalQuestions,
      currentQuestionNumber: 1,
      questions: [{ question: firstChallenge?.title || firstQuestion, ...(firstChallenge ? { codingChallenge: firstChallenge, hintsRevealed: 0 } : {}), questionNumber: 1, askedAt, context: resumeQuestion ? 'Local resume-based opening question' : 'Opening question', promptVersion: firstChallenge ? 'coding-bank.v1' : resumeQuestion ? 'resume-local.v1' : PROMPT_VERSIONS.interview }],
      topicLedger: [{ questionNumber: 1, label: deriveTopicLabel(firstChallenge?.title || firstQuestion, focusArea), state: 'asked', askedAt }],
      conversationHistory: [{ role: 'assistant', content: firstQuestion, timestamp: new Date() }],
    });

    return res.status(201).json({
      success: true,
      session: {
        id: session.id,
        role: session.role,
        difficulty: session.difficulty,
        interviewType: session.interviewType,
        targetCompany: session.targetCompany,
        focusArea: session.focusArea,
        currentQuestion: firstQuestion,
        currentQuestionNumber: 1,
        totalQuestions: session.totalQuestions,
        status: session.status,
      },
    });
  } catch (error) {
    return next(error);
  }
};

export const submitAnswer = async (req, res, next) => {
  try {
    const sessionId = Number(req.params.sessionId);
    const answer = String(req.body.answer || '').trim();
    const timeSpent = Math.max(0, Math.min(86_400, Number(req.body.timeSpent) || 0));
    const isVoiceAnswer = Boolean(req.body.isVoiceAnswer);
    const submissionId = String(req.body.submissionId || randomUUID()).slice(0, 100);
    if (!Number.isSafeInteger(sessionId) || sessionId < 1) return res.status(400).json({ success: false, message: 'Invalid interview session.' });
    if (!answer || answer.length > 12_000) return res.status(400).json({ success: false, message: 'Answer must be between 1 and 12,000 characters.' });
    if (!/^[a-zA-Z0-9_-]{8,100}$/.test(submissionId)) return res.status(400).json({ success: false, message: 'Answer submission identifier is invalid.' });

    const code = String(req.body.code || '').trim();
    const submittedDiagram = sanitizeArchitectureDiagram(req.body.diagram);
    const language = String(req.body.language || 'javascript').toLowerCase();
    const reportedTests = req.body.sampleTests && typeof req.body.sampleTests === 'object' ? req.body.sampleTests : {};
    const reportedTotal = Math.max(0, Math.min(20, Number(reportedTests.total) || 0));
    const sampleTests = { passed: Math.max(0, Math.min(reportedTotal, Number(reportedTests.passed) || 0)), total: reportedTotal };

    // Claim this question once before spending tokens on follow-up or final evaluation.
    const claim = await InterviewSession.sequelize.transaction(async (transaction) => {
      const session = await InterviewSession.findOne({ where: { id: sessionId, userId: req.user.id }, transaction, lock: transaction.LOCK.UPDATE });
      if (!session) return { error: 'not-found' };
      const answers = Array.isArray(session.answers) ? [...session.answers] : [];
      const diagram = session.interviewType === 'System Design' ? submittedDiagram : null;
      const rawSpeakingSeconds = req.body.communicationMetrics && typeof req.body.communicationMetrics === 'object'
        ? req.body.communicationMetrics.speechDurationSeconds
        : null;
      const communicationMetrics = isVoiceAnswer && !isCoding
        ? analyzeCommunication(answer, { speechDurationSeconds: rawSpeakingSeconds, interviewType: session.interviewType })
        : null;
      const submission = inspectSubmission({ answers, submissionId, answer, code, language, diagram, communicationMetrics });
      if (submission.kind === 'mismatch') return { error: 'submission-mismatch' };
      if (submission.kind === 'replay') return { replay: submission.response };
      if (submission.kind === 'processing') return { processing: true };
      const prior = submission.kind === 'retry' ? submission.prior : null;
      if (session.status !== 'in-progress') return { error: 'complete' };
      const questionNumber = Number(session.currentQuestionNumber);
      if (!prior && answers.some((item) => Number(item.questionNumber) === questionNumber)) return { error: 'already-answered' };
      const isCoding = session.interviewType === 'Coding';
      if (isCoding && (!code || code.length > 12_000)) return { error: 'invalid-code' };
      if (isCoding && answer.length > 4_000) return { error: 'long-explanation' };
      if (isCoding && language !== 'javascript') return { error: 'unsupported-language' };

      if (prior) {
        const priorIndex = answers.indexOf(prior);
        answers[priorIndex] = { ...prior, processingStartedAt: new Date() };
      } else {
        answers.push({
          submissionId,
          answer,
          ...(isCoding ? { explanation: answer, code, language, sampleTests } : {}),
          ...(session.interviewType === 'System Design' && diagram ? { diagram } : {}),
          ...(communicationMetrics ? { communicationMetrics } : {}),
          questionNumber,
          submittedAt: new Date(),
          processingStartedAt: new Date(),
          timeSpent,
          isVoiceAnswer: isCoding ? false : isVoiceAnswer,
        });
      }
      const history = Array.isArray(session.conversationHistory) ? [...session.conversationHistory] : [];
      if (!prior) {
        const content = isCoding
          ? `Candidate explanation:\n${answer}\n\nCandidate code (${language}):\n${code}\n\nLocally reported sample tests: ${sampleTests.passed}/${sampleTests.total} (unverified by server).`
          : answer;
        history.push({ role: 'user', content, timestamp: new Date() });
      }
      const questionEntry = (Array.isArray(session.questions) ? session.questions : []).find((item) => Number(item.questionNumber) === questionNumber);
      const topicLedger = ensureTopicLedger(session);
      if (!topicLedger.some((item) => Number(item.questionNumber) === questionNumber)) {
        topicLedger.push({ questionNumber, label: deriveTopicLabel(questionEntry?.question, session.focusArea), state: 'asked', askedAt: questionEntry?.askedAt || null });
      }
      const updatedLedger = markTopicAnswered(topicLedger, questionNumber, answer);
      await session.update({ answers, conversationHistory: history, topicLedger: updatedLedger }, { transaction });
      return { session, answers, history, questionNumber, isCoding };
    });

    if (claim.error === 'not-found') return res.status(404).json({ success: false, message: 'Interview session not found.' });
    if (claim.error === 'complete') return res.status(409).json({ success: false, message: 'This interview is already complete.' });
    if (claim.error === 'already-answered') return res.status(409).json({ success: false, message: 'This answer was already submitted. Refresh the session to continue.' });
    if (claim.error === 'submission-mismatch') return res.status(409).json({ success: false, message: 'This submission identifier belongs to a different answer. Refresh the session to continue.' });
    if (claim.error === 'invalid-code') return res.status(400).json({ success: false, message: 'Add a code solution between 1 and 12,000 characters.' });
    if (claim.error === 'long-explanation') return res.status(400).json({ success: false, message: 'Keep your approach explanation under 4,000 characters.' });
    if (claim.error === 'unsupported-language') return res.status(400).json({ success: false, message: 'JavaScript is the supported coding language right now.' });
    if (claim.processing) return res.status(202).json({ success: true, processing: true, retryAfterMs: 1200 });
    if (claim.replay) return res.json(claim.replay);

    const { session, answers, history, questionNumber, isCoding } = claim;
    const releaseLease = async () => {
      try {
        await InterviewSession.sequelize.transaction(async (transaction) => {
          const current = await InterviewSession.findOne({ where: { id: sessionId, userId: req.user.id }, transaction, lock: transaction.LOCK.UPDATE });
          if (!current) return;
          const currentAnswers = Array.isArray(current.answers) ? [...current.answers] : [];
          const index = currentAnswers.findIndex((item) => item.submissionId === submissionId);
          if (index >= 0 && !currentAnswers[index].responseSnapshot) {
            currentAnswers[index] = { ...currentAnswers[index], processingStartedAt: null };
            await current.update({ answers: currentAnswers }, { transaction });
          }
        });
      } catch {
        // The lease expires if MySQL is temporarily unavailable.
      }
    };

    try {
      if (questionNumber >= session.totalQuestions) {
        const evaluation = await waitFor(evaluateInterview(session.role, session.difficulty, session.interviewType, history, answers, session.questions), 45_000, 'Interview evaluation');
        const result = await InterviewSession.sequelize.transaction(async (transaction) => {
          const current = await InterviewSession.findOne({ where: { id: sessionId, userId: req.user.id }, transaction, lock: transaction.LOCK.UPDATE });
          if (!current) throw new Error('Interview session not found.');
          const currentAnswers = Array.isArray(current.answers) ? [...current.answers] : [];
          const index = currentAnswers.findIndex((item) => item.submissionId === submissionId);
          if (index < 0) throw new Error('Answer submission could not be finalized.');
          if (currentAnswers[index].responseSnapshot) return currentAnswers[index].responseSnapshot;
          const score = Math.max(0, Math.min(100, Math.round(Number(evaluation.overallScore) || 0)));
          const snapshot = { success: true, completed: true, session: { id: current.id, status: 'completed', score, feedback: evaluation } };
          currentAnswers[index] = { ...currentAnswers[index], processingStartedAt: null, responseSnapshot: snapshot };
          await current.update({ answers: currentAnswers, topicLedger: markTopicsEvaluated(ensureTopicLedger(current), evaluation.questionBreakdown), aiFeedback: evaluation, score, status: 'completed', completedAt: new Date() }, { transaction });
          await User.increment('interviewCount', { by: 1, where: { id: req.user.id }, transaction });
          return snapshot;
        });
        return res.json(result);
      }

      const context = session.focusArea ? `Focus area: ${session.focusArea}` : '';
      const nextQuestionNumber = questionNumber + 1;
      const nextChallenge = isCoding ? getCodingChallenge(session.difficulty, session.focusArea, nextQuestionNumber) : null;
      const answerIndex = answers.findIndex((item) => item.submissionId === submissionId);
      const submittedAnswer = answers[answerIndex]?.answer || answer;
      const nextQuestion = nextChallenge
        ? `${nextChallenge.title}\n\n${nextChallenge.prompt}`
        : await waitFor(generateFollowUpQuestion(session.role, session.difficulty, session.interviewType, history, submittedAnswer, nextQuestionNumber, context), 25_000, 'Follow-up generation');

      const result = await InterviewSession.sequelize.transaction(async (transaction) => {
        const current = await InterviewSession.findOne({ where: { id: sessionId, userId: req.user.id }, transaction, lock: transaction.LOCK.UPDATE });
        if (!current) throw new Error('Interview session not found.');
        const currentAnswers = Array.isArray(current.answers) ? [...current.answers] : [];
        const index = currentAnswers.findIndex((item) => item.submissionId === submissionId);
        if (index < 0) throw new Error('Answer submission could not be finalized.');
        if (currentAnswers[index].responseSnapshot) return currentAnswers[index].responseSnapshot;
        if (Number(current.currentQuestionNumber) !== questionNumber || current.status !== 'in-progress') throw new Error('The interview changed while this answer was being processed. Refresh the session.');
        const askedAt = new Date();
        const questions = [...(Array.isArray(current.questions) ? current.questions : []), {
          question: nextChallenge?.title || nextQuestion,
          ...(nextChallenge ? { codingChallenge: nextChallenge, hintsRevealed: 0 } : {}),
          questionNumber: nextQuestionNumber,
          askedAt,
          context: `Response to question ${questionNumber}`,
          promptVersion: nextChallenge ? 'coding-bank.v1' : PROMPT_VERSIONS.interview,
        }];
        const topicLedger = ensureTopicLedger(current);
        topicLedger.push({ questionNumber: nextQuestionNumber, label: deriveTopicLabel(nextChallenge?.title || nextQuestion, current.focusArea), state: 'asked', askedAt });
        const nextHistory = [...(Array.isArray(current.conversationHistory) ? current.conversationHistory : []), { role: 'assistant', content: nextQuestion, timestamp: new Date() }];
        const snapshot = {
          success: true,
          completed: false,
          session: { id: current.id, currentQuestion: nextQuestion, currentQuestionNumber: nextQuestionNumber, totalQuestions: current.totalQuestions, status: current.status, questions: questionsForClient(questions), role: current.role, difficulty: current.difficulty, interviewType: current.interviewType, targetCompany: current.targetCompany },
        };
        currentAnswers[index] = { ...currentAnswers[index], processingStartedAt: null, responseSnapshot: snapshot };
        await current.update({ currentQuestionNumber: nextQuestionNumber, questions, conversationHistory: nextHistory, answers: currentAnswers, topicLedger }, { transaction });
        return snapshot;
      });
      return res.json(result);
    } catch (error) {
      await releaseLease();
      throw error;
    }
  } catch (error) {
    return next(error);
  }
};

export const revealCodingHint = async (req, res, next) => {
  try {
    const sessionId = Number(req.params.sessionId);
    if (!Number.isSafeInteger(sessionId) || sessionId < 1) {
      return res.status(400).json({ success: false, message: 'Invalid interview session.' });
    }
    const session = await InterviewSession.findOne({ where: { id: sessionId, userId: req.user.id } });
    if (!session) return res.status(404).json({ success: false, message: 'Interview session not found.' });
    if (session.interviewType !== 'Coding' || session.status !== 'in-progress') {
      return res.status(409).json({ success: false, message: 'Hints are available during an active coding challenge.' });
    }
    const questions = Array.isArray(session.questions) ? [...session.questions] : [];
    const index = questions.findIndex((item) => Number(item.questionNumber) === Number(session.currentQuestionNumber));
    const current = questions[index];
    const hints = current?.codingChallenge?.hints || [];
    const revealed = Number(current?.hintsRevealed) || 0;
    if (!current || revealed >= hints.length) {
      return res.status(409).json({ success: false, message: 'No more hints are available for this challenge.' });
    }
    questions[index] = { ...current, hintsRevealed: revealed + 1 };
    await session.update({ questions });
    return res.json({ success: true, hint: hints[revealed], hintsRevealed: revealed + 1, totalHints: hints.length });
  } catch (error) {
    return next(error);
  }
};

export const getInterviewSession = async (req, res, next) => {
  try {
    const sessionId = Number(req.params.sessionId);
    if (!Number.isSafeInteger(sessionId) || sessionId < 1) {
      return res.status(400).json({ success: false, message: 'Invalid interview session.' });
    }
    const session = await InterviewSession.findOne({ where: { id: sessionId, userId: req.user.id } });
    if (!session) return res.status(404).json({ success: false, message: 'Interview session not found.' });
    return res.json({ success: true, session: sessionData(session) });
  } catch (error) {
    return next(error);
  }
};

export const getInterviewHistory = async (req, res, next) => {
  try {
    const requestedLimit = Number(req.query.limit ?? 30);
    const limit = Number.isSafeInteger(requestedLimit) ? Math.max(1, Math.min(50, requestedLimit)) : 30;
    const status = String(req.query.status || 'all');
    if (!['all', 'in-progress', 'completed', 'abandoned'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Select a valid session status.' });
    }
    const search = String(req.query.search || '').trim().slice(0, 100);
    const cursor = req.query.cursor ? decodeHistoryCursor(req.query.cursor) : null;
    if (req.query.cursor && !cursor) {
      return res.status(400).json({ success: false, message: 'The session page cursor is invalid.' });
    }
    const filters = [{ userId: req.user.id }];
    if (status !== 'all') filters.push({ status });
    if (search) {
      const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`;
      filters.push({ [Op.or]: [
        { role: { [Op.like]: pattern } },
        { targetCompany: { [Op.like]: pattern } },
        { interviewType: { [Op.like]: pattern } },
        { focusArea: { [Op.like]: pattern } },
      ] });
    }
    if (cursor) {
      filters.push({ [Op.or]: [
        { createdAt: { [Op.lt]: cursor.createdAt } },
        { createdAt: cursor.createdAt, id: { [Op.lt]: cursor.id } },
      ] });
    }
    const sessions = await InterviewSession.findAll({
      where: { [Op.and]: filters },
      attributes: ['id', 'role', 'difficulty', 'interviewType', 'targetCompany', 'focusArea', 'score', 'status', 'currentQuestionNumber', 'totalQuestions', 'createdAt', 'completedAt'],
      order: [['createdAt', 'DESC'], ['id', 'DESC']],
      limit: limit + 1,
    });
    const hasMore = sessions.length > limit;
    const page = hasMore ? sessions.slice(0, limit) : sessions;
    return res.json({
      success: true,
      count: page.length,
      hasMore,
      nextCursor: hasMore && page.length ? encodeHistoryCursor(page[page.length - 1]) : null,
      sessions: page.map(sessionData),
    });
  } catch (error) {
    return next(error);
  }
};

export const getAnalytics = async (req, res, next) => {
  try {
    const where = { userId: req.user.id, status: 'completed' };
    const [totalInterviews, averageRow, scoreRows, roleRows, difficultyRows, typeRows, progressRows, insightRows] = await Promise.all([
      InterviewSession.count({ where }),
      InterviewSession.findOne({ where, attributes: [[fn('AVG', col('score')), 'averageScore']], raw: true }),
      InterviewSession.findAll({ where, attributes: ['score'], raw: true }),
      InterviewSession.findAll({ where, attributes: ['role', [fn('COUNT', col('id')), 'count']], group: ['role'], raw: true }),
      InterviewSession.findAll({ where, attributes: ['difficulty', [fn('COUNT', col('id')), 'count']], group: ['difficulty'], raw: true }),
      InterviewSession.findAll({ where, attributes: ['interviewType', [fn('COUNT', col('id')), 'count']], group: ['interviewType'], raw: true }),
      InterviewSession.findAll({ where, attributes: ['id', 'role', 'score', 'createdAt'], order: [['createdAt', 'DESC']], limit: 12, raw: true }),
      InterviewSession.findAll({ where, attributes: ['aiFeedback', 'completedAt', 'interviewType'], order: [['completedAt', 'DESC']], limit: 300, raw: true }),
    ]);
    const scoreDistribution = {
      excellent: scoreRows.filter((entry) => entry.score >= 85).length,
      strong: scoreRows.filter((entry) => entry.score >= 70 && entry.score < 85).length,
      developing: scoreRows.filter((entry) => entry.score >= 50 && entry.score < 70).length,
      focus: scoreRows.filter((entry) => entry.score < 50).length,
    };
    const toMap = (rows, key) => Object.fromEntries(rows.map((entry) => [entry[key], Number(entry.count)]));
    const progressOverTime = progressRows.reverse().map((entry) => ({
      date: entry.createdAt,
      score: Number(entry.score),
      role: entry.role,
    }));
    const topicCounts = new Map();
    for (const row of insightRows) {
      const feedback = row.aiFeedback && typeof row.aiFeedback === 'object' ? row.aiFeedback : {};
      for (const topic of new Set([...(Array.isArray(feedback.missedTopics) ? feedback.missedTopics : []), ...(Array.isArray(feedback.weaknesses) ? feedback.weaknesses : [])])) {
        const cleanTopic = String(topic || '').trim().slice(0, 120);
        if (!cleanTopic) continue;
        const entry = topicCounts.get(cleanTopic) || { mentions: 0, modes: {} };
        entry.mentions += 1;
        entry.modes[row.interviewType] = (entry.modes[row.interviewType] || 0) + 1;
        topicCounts.set(cleanTopic, entry);
      }
    }
    const focusTopics = [...topicCounts.entries()]
      .sort((left, right) => right[1].mentions - left[1].mentions)
      .slice(0, 6)
      .map(([topic, entry]) => ({
        topic,
        mentions: entry.mentions,
        interviewType: Object.entries(entry.modes).sort((left, right) => right[1] - left[1])[0]?.[0] || 'Technical',
      }));
    let timeZone = String(req.query.timeZone || 'UTC').slice(0, 80);
    try { new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date()); } catch { timeZone = 'UTC'; }
    const dayFormatter = new Intl.DateTimeFormat('en-CA', { timeZone, year: 'numeric', month: '2-digit', day: '2-digit' });
    const dayKey = (value) => {
      const parts = Object.fromEntries(dayFormatter.formatToParts(new Date(value)).map((part) => [part.type, part.value]));
      return `${parts.year}-${parts.month}-${parts.day}`;
    };
    const completedDays = new Set(insightRows.map((row) => row.completedAt && dayKey(row.completedAt)).filter(Boolean));
    const todayKey = dayKey(new Date());
    const [year, month, day] = todayKey.split('-').map(Number);
    const cursor = new Date(Date.UTC(year, month - 1, day));
    if (!completedDays.has(todayKey)) cursor.setUTCDate(cursor.getUTCDate() - 1);
    let practiceStreakDays = 0;
    while (completedDays.has(cursor.toISOString().slice(0, 10))) {
      practiceStreakDays += 1;
      cursor.setUTCDate(cursor.getUTCDate() - 1);
    }
    return res.json({
      success: true,
      analytics: {
        totalInterviews,
        averageScore: Number(Number(averageRow?.averageScore || 0).toFixed(1)),
        scoreDistribution,
        roleDistribution: toMap(roleRows, 'role'),
        difficultyDistribution: toMap(difficultyRows, 'difficulty'),
        interviewTypeDistribution: toMap(typeRows, 'interviewType'),
        focusTopics,
        practiceStreakDays,
        progressOverTime,
      },
    });
  } catch (error) {
    return next(error);
  }
};
