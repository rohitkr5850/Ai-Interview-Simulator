import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { FiArrowLeft, FiCheckCircle, FiClock, FiCode, FiDownload, FiHelpCircle, FiMic, FiMicOff, FiSend, FiTarget, FiVolume2, FiVolumeX, FiZap } from 'react-icons/fi';
import { interviewService } from '../services/interviewService.js';
import CodingWorkspace from '../components/CodingWorkspace.jsx';
import ArchitectureCanvas from '../components/ArchitectureCanvas.jsx';
import { useSpeechToText } from '../hooks/useSpeechToText.js';
import { useSpeechSynthesis } from '../hooks/useSpeechSynthesis.js';

const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const listValue = (value) => Array.isArray(value) ? value.filter(Boolean) : [];
const draftKeyFor = (sessionId, questionNumber) => `interview-coding-draft:${sessionId}:${questionNumber}`;
const designDraftKeyFor = (sessionId, questionNumber) => `interview-design-draft:${sessionId}:${questionNumber}`;
const designFields = [
  { key: 'goals', title: 'Goals & constraints', hint: 'Users, core requirements, scale and assumptions' },
  { key: 'architecture', title: 'Components & data flow', hint: 'Services, boundaries, reads/writes and request flow' },
  { key: 'data', title: 'Data & interfaces', hint: 'Key entities, APIs, events or storage choices' },
  { key: 'tradeoffs', title: 'Scale, failures & trade-offs', hint: 'Bottlenecks, reliability, security and what you would change' },
];
const emptyDesign = () => ({ goals: '', architecture: '', data: '', tradeoffs: '', diagram: { nodes: [], edges: [], annotation: '' } });
const summarizeArchitectureDiagram = (diagram = {}) => {
  const nodes = Array.isArray(diagram.nodes) ? diagram.nodes : [];
  const edges = Array.isArray(diagram.edges) ? diagram.edges : [];
  if (!nodes.length && !String(diagram.annotation || '').trim()) return '';
  const labels = new Map(nodes.map((node) => [node.id, node.label]));
  return [
    'Architecture diagram:',
    nodes.length ? `Components: ${nodes.map((node) => node.label).join(', ')}` : '',
    edges.length ? `Connections: ${edges.map((edge) => `${labels.get(edge.from) || 'Unknown'} -> ${labels.get(edge.to) || 'Unknown'}`).join('; ')}` : '',
    diagram.annotation?.trim() ? `Diagram note: ${diagram.annotation.trim()}` : '',
  ].filter(Boolean).join('\n');
};

export default function Interview() {
  const { sessionId } = useParams();
  const [session, setSession] = useState(null);
  const [answer, setAnswer] = useState('');
  const [code, setCode] = useState('');
  const [explanation, setExplanation] = useState('');
  const [design, setDesign] = useState(emptyDesign);
  const [sampleTests, setSampleTests] = useState(null);
  const [elapsed, setElapsed] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [revealingHint, setRevealingHint] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState(null);
  const startedAt = useRef(Date.now());
  const answerRef = useRef(null);
  const submissionIdRef = useRef(null);
  const { isListening, transcript, interimTranscript, speechDurationSeconds, error: speechError, startListening, stopListening, resetTranscript } = useSpeechToText();
  const { isSupported: speechOutputSupported, isSpeaking, error: speechOutputError, speak, stop: stopSpeaking } = useSpeechSynthesis();
  const sessionIdForTimer = session?.id;
  const questionNumberForTimer = session?.currentQuestionNumber;
  const interviewIsRunning = session?.status === 'in-progress';

  const refresh = useCallback(async () => {
    setError('');
    try {
      const response = await interviewService.getInterviewSession(sessionId);
      const data = response.session;
      startedAt.current = Date.now();
      setSession(data);
      if (data.status === 'completed' && data.aiFeedback) setFeedback(data.aiFeedback);
    } catch (err) {
      setError(err.response?.data?.message || 'This interview could not be loaded.');
    } finally { setLoading(false); }
  }, [sessionId]);

  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => {
    if (!interviewIsRunning) return undefined;
    const timer = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt.current) / 1000)), 1000);
    return () => window.clearInterval(timer);
  }, [sessionIdForTimer, questionNumberForTimer, interviewIsRunning]);
  useEffect(() => {
    if (transcript && !isListening) setAnswer((current) => `${current}${current ? ' ' : ''}${transcript}`);
  }, [transcript, isListening]);
  useEffect(() => {
    stopSpeaking();
  }, [session?.id, session?.currentQuestionNumber, stopSpeaking]);

  const activeSessionId = session?.id;
  const activeQuestionNumber = session?.currentQuestionNumber;
  const activeInterviewType = session?.interviewType;
  const designHasContent = designFields.some((field) => String(design[field.key] || '').trim())
    || Boolean(design.diagram?.nodes?.length)
    || Boolean(String(design.diagram?.annotation || '').trim());
  const currentQuestionEntry = useMemo(() => {
    if (!session) return null;
    return (session.questions || []).find((item) => Number(item.questionNumber) === Number(session.currentQuestionNumber)) || null;
  }, [session]);
  const codingChallenge = currentQuestionEntry?.codingChallenge || null;
  const currentQuestion = currentQuestionEntry?.question || session?.currentQuestion;
  const progress = session ? Math.min(100, (Number(session.currentQuestionNumber) / Number(session.totalQuestions || 1)) * 100) : 0;
  const codingChallengeId = codingChallenge?.id;
  const codingStarterCode = codingChallenge?.starterCode;

  useEffect(() => {
    if (!activeSessionId || activeInterviewType !== 'Coding' || !codingStarterCode) return;
    let draft = null;
    try { draft = JSON.parse(localStorage.getItem(draftKeyFor(activeSessionId, activeQuestionNumber)) || 'null'); } catch { draft = null; }
    setCode(typeof draft?.code === 'string' ? draft.code : codingStarterCode);
    setExplanation(typeof draft?.explanation === 'string' ? draft.explanation : '');
    setSampleTests(null);
  }, [activeSessionId, activeQuestionNumber, activeInterviewType, codingChallengeId, codingStarterCode]);

  useEffect(() => {
    if (!activeSessionId || activeInterviewType !== 'Coding' || !codingChallengeId) return;
    try {
      localStorage.setItem(draftKeyFor(activeSessionId, activeQuestionNumber), JSON.stringify({ code, explanation }));
    } catch { /* Draft saving is best effort when browser storage is unavailable. */ }
  }, [code, explanation, activeSessionId, activeQuestionNumber, activeInterviewType, codingChallengeId]);

  useEffect(() => {
    if (!activeSessionId || activeInterviewType !== 'System Design') return;
    let draft = null;
    try { draft = JSON.parse(localStorage.getItem(designDraftKeyFor(activeSessionId, activeQuestionNumber)) || 'null'); } catch { draft = null; }
    const base = emptyDesign();
    const saved = draft && typeof draft === 'object' ? draft : {};
    setDesign({ ...base, ...saved, diagram: { ...base.diagram, ...(saved.diagram && typeof saved.diagram === 'object' ? saved.diagram : {}) } });
  }, [activeSessionId, activeQuestionNumber, activeInterviewType]);

  useEffect(() => {
    if (!activeSessionId || activeInterviewType !== 'System Design') return;
    const timer = window.setTimeout(() => {
      try { localStorage.setItem(designDraftKeyFor(activeSessionId, activeQuestionNumber), JSON.stringify(design)); } catch { /* Draft saving is best effort. */ }
    }, 250);
    return () => window.clearTimeout(timer);
  }, [design, activeSessionId, activeQuestionNumber, activeInterviewType]);

  const handleRunResult = useCallback((result) => setSampleTests(result), []);

  const exportScorecard = (score, result) => {
    const lines = [
      'INTERVIEW STUDIO · PRACTICE SCORECARD',
      `${session.role} · ${session.difficulty} · ${session.interviewType}`,
      `Score: ${score}/100`,
      session.targetCompany ? `Company: ${session.targetCompany}` : '',
      '',
      'WHAT WENT WELL', ...listValue(result.strengths).map((item) => `- ${item}`), '',
      'WHAT TO SHARPEN', ...listValue(result.weaknesses).map((item) => `- ${item}`), '',
      'MISSED TOPICS', ...listValue(result.missedTopics).map((item) => `- ${item}`), '',
      'NEXT STEPS', ...listValue(result.suggestions).map((item) => `- ${item}`), '',
      ...(Array.isArray(result.questionBreakdown) ? result.questionBreakdown.flatMap((item) => [`Question ${item.questionNumber}: ${item.title || ''}`, item.feedback || '', item.evidence ? `Evidence: ${item.evidence}` : '', item.gap ? `Gap: ${item.gap}` : '', item.improvedAnswer ? `Example answer: ${item.improvedAnswer}` : '', item.practiceDrill ? `Practice: ${item.practiceDrill}` : '', '']) : []),
      result.detailedEvaluation || '',
    ].filter((line) => line !== undefined);
    const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `interview-scorecard-${new Date().toISOString().slice(0, 10)}.txt`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const revealHint = async () => {
    if (revealingHint) return;
    setRevealingHint(true);
    setError('');
    try {
      const response = await interviewService.revealCodingHint(sessionId);
      setSession((current) => ({
        ...current,
        questions: (current.questions || []).map((item) => Number(item.questionNumber) === Number(current.currentQuestionNumber)
          ? { ...item, hintsRevealed: response.hintsRevealed, codingChallenge: { ...item.codingChallenge, hints: [...(item.codingChallenge?.hints || []), response.hint], totalHints: response.totalHints } }
          : item),
      }));
    } catch (err) {
      setError(err.response?.data?.message || 'A hint could not be loaded.');
    } finally { setRevealingHint(false); }
  };

  const submit = async (event) => {
    event.preventDefault();
    const coding = session?.interviewType === 'Coding';
    const designAnswer = [...designFields.map((field) => `${field.title}:\n${String(design[field.key] || '').trim()}`).filter((value) => !value.endsWith('\n')), summarizeArchitectureDiagram(design.diagram)].filter(Boolean).join('\n\n');
    const responseText = coding ? explanation.trim() : session?.interviewType === 'System Design' ? designAnswer : answer.trim();
    if (!responseText || (coding && !code.trim()) || submitting) return;
    setSubmitting(true);
    setError('');
    const submittedQuestionNumber = session.currentQuestionNumber;
    if (!submissionIdRef.current) submissionIdRef.current = globalThis.crypto?.randomUUID?.() || `submission-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      const response = await interviewService.submitAnswer(
        sessionId,
        responseText,
        elapsed,
        coding ? false : isListening || Boolean(transcript),
        coding ? { code: code.trim(), language: 'javascript', sampleTests: sampleTests || { passed: 0, total: codingChallenge?.examples?.length || 0 } } : null,
        submissionIdRef.current,
        submittedQuestionNumber,
        session.interviewType === 'System Design' ? design.diagram : null,
        transcript ? { speechDurationSeconds } : null
      );
      submissionIdRef.current = null;
      setAnswer('');
      setExplanation('');
      setDesign(emptyDesign());
      resetTranscript();
      startedAt.current = Date.now();
      setElapsed(0);
      if (coding) localStorage.removeItem(draftKeyFor(session.id, submittedQuestionNumber));
      if (session.interviewType === 'System Design') localStorage.removeItem(designDraftKeyFor(session.id, submittedQuestionNumber));
      if (response.completed) {
        setFeedback(response.session.feedback);
        setSession((value) => ({ ...value, status: 'completed', score: response.session.score, aiFeedback: response.session.feedback }));
      } else {
        await refresh();
        if (!coding) window.setTimeout(() => answerRef.current?.focus(), 0);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Your answer could not be saved. Please try again.');
    } finally { setSubmitting(false); }
  };

  if (loading) return <main className="studio-container grid min-h-[55vh] place-items-center"><div className="text-center"><div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[var(--line)] border-t-[#809f3a]"/><p className="mt-4 text-sm studio-muted">Opening your interview…</p></div></main>;
  if (!session) return <main className="studio-container py-16"><section className="studio-card mx-auto max-w-xl p-8 text-center"><div className="studio-eyebrow">Interview unavailable</div><h1 className="mt-3 text-2xl font-black">We couldn’t open this session.</h1><p className="mt-2 studio-muted">{error}</p><Link className="studio-button studio-button-primary mt-6" to="/interviews">Go to sessions</Link></section></main>;

  if (session.status === 'completed') {
    const finalFeedback = feedback || session.aiFeedback || {};
    const score = Math.max(0, Math.min(100, Number(finalFeedback.overallScore ?? session.score ?? 0)));
    const sections = [
      { title: 'What went well', items: listValue(finalFeedback.strengths), tone: 'text-[#5e7a26]' },
      { title: 'What to sharpen', items: listValue(finalFeedback.weaknesses), tone: 'text-[#a45c35]' },
      { title: 'Your next steps', items: listValue(finalFeedback.suggestions), tone: 'text-[var(--ink)]' },
    ];
    const missedTopics = listValue(finalFeedback.missedTopics);
    const practiceType = ['Coding', 'System Design', 'HR', 'Mixed', 'Technical'].includes(session.interviewType) ? session.interviewType : 'Technical';
    const practiceFocus = [...new Set(missedTopics)].slice(0, 3).join(', ') || session.focusArea || session.role;
    const practiceUrl = `/interviews/new?type=${encodeURIComponent(practiceType)}&focus=${encodeURIComponent(practiceFocus)}`;
    const rubric = finalFeedback.codingRubric || {};
    const systemDesignRubric = finalFeedback.systemDesignRubric;
    const answerRubricDimensions = [
      ['Accuracy', 'technicalAccuracy'], ['Relevance', 'relevance'], ['Understanding', 'conceptualUnderstanding'], ['Reasoning', 'problemSolving'],
      ['Communication', 'communicationClarity'], ['Depth', 'depth'], ['Practical use', 'practicalUnderstanding'], ['Structure', 'structure'], ['Completeness', 'completeness'],
    ];
    const systemDesignDimensions = [
      ['Scalability', 'scalability'], ['Availability', 'availability'], ['Reliability', 'reliability'], ['Data consistency', 'dataConsistency'],
      ['Security', 'security'], ['Fault tolerance', 'faultTolerance'], ['Performance', 'performance'], ['Trade-offs', 'tradeoffs'],
    ];

    return <main className="studio-container studio-page-enter py-9 sm:py-14">
      <Link to="/interviews" className="inline-flex items-center gap-2 text-sm font-bold studio-muted"><FiArrowLeft/> All sessions</Link>
      <section className="studio-card mx-auto mt-6 max-w-5xl overflow-hidden">
        <div className="bg-[#1e2923] p-7 text-white sm:p-10">
          <div className="studio-eyebrow text-[#c7f36b]">Round complete · practice signal</div>
          <div className="mt-4 flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
            <div><h1 className="text-3xl font-black sm:text-4xl">Good work showing up.</h1><p className="mt-2 break-words text-sm text-white/65">{session.role} · {session.difficulty} · {session.interviewType}</p></div>
            <div className="flex items-baseline gap-2"><span className="text-6xl font-black tracking-tighter text-[#c7f36b]">{score}</span><span className="text-sm text-white/55">/ 100</span></div>
          </div>
          <div className="mt-7 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-[#c7f36b]" style={{ width: `${score}%` }}/></div>
        </div>
        <div className="p-5 sm:p-9">
          {finalFeedback.evaluationMode === 'local-fallback' && <div className="mb-5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">This is a local practice estimate. AI evaluation was unavailable, so it is not a correctness assessment.</div>}
          {session.interviewType === 'System Design' && <section className="mb-5 rounded-2xl border border-[var(--line)] p-5"><div className="studio-eyebrow">Architecture review</div><h2 className="mt-1 text-lg font-black">System design rubric</h2>{systemDesignRubric ? <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{systemDesignDimensions.map(([label, key]) => { const dimension = systemDesignRubric[key] || { score: null }; return <article key={key} className="rounded-xl bg-[var(--surface-raised)] p-3"><div className="flex items-start justify-between gap-2"><h3 className="text-xs font-bold">{label}</h3><span className="text-sm font-black">{dimension.score === null || dimension.score === undefined ? '—' : Number(dimension.score)}<span className="ml-0.5 text-[10px] font-semibold studio-muted">{dimension.score === null || dimension.score === undefined ? 'unscored' : '/100'}</span></span></div>{dimension.evidence && <p className="mt-2 text-[11px] leading-4 studio-muted">{dimension.evidence}</p>}{dimension.gap && <p className="mt-2 text-[11px] leading-4"><b>Gap:</b> {dimension.gap}</p>}</article>; })}</div> : <p className="mt-3 text-sm studio-muted">The AI diagram rubric is unavailable for this result; no dimension scores were generated.</p>}<p className="mt-3 text-[11px] leading-5 studio-muted">Practice feedback only. Diagram scores use the submitted components, connections and notes; layout position is not scored.</p></section>}
          {session.interviewType === 'Coding' && <div className="mb-5 rounded-2xl border border-[var(--line)] p-5"><div className="flex items-center gap-2 text-sm font-black"><FiCode className="text-[#789c2d]"/> Coding rubric</div><div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">{[['Correctness', rubric.correctness], ['Complexity', rubric.complexity], ['Edge cases', rubric.edgeCases], ['Explanation', rubric.explanation]].map(([label, value]) => <div key={label} className="rounded-xl bg-[var(--surface-raised)] p-3"><div className="text-[10px] font-bold uppercase tracking-wide studio-muted">{label}</div><div className="mt-2 text-xl font-black">{Number(value || 0)}<span className="ml-1 text-xs font-semibold studio-muted">/100</span></div></div>)}</div><p className="mt-3 text-[11px] leading-5 studio-muted">Scores are practice feedback. Public sample checks run in your browser and are not hidden-test verification.</p></div>}
          <div className="grid gap-4 sm:grid-cols-3">{sections.map((section) => <article className="studio-card-raised p-5" key={section.title}><h2 className={`text-sm font-black ${section.tone}`}>{section.title}</h2>{section.items.length ? <ul className="mt-3 space-y-2 text-sm leading-6 studio-muted">{section.items.slice(0, 5).map((item, index) => <li key={`${item}-${index}`}>• {item}</li>)}</ul> : <p className="mt-3 text-sm studio-muted">No notes were returned for this section.</p>}</article>)}</div>
          {missedTopics.length > 0 && <div className="mt-5 rounded-2xl border border-[#9bb94a]/40 bg-[#c7f36b]/10 p-5"><div className="studio-eyebrow">Turn this into your next win</div><h2 className="mt-2 text-lg font-black">Practice the gaps from this round.</h2><div className="mt-3 flex flex-wrap gap-2">{missedTopics.slice(0, 5).map((topic) => <span className="studio-pill" key={topic}>{topic}</span>)}</div><Link to={practiceUrl} className="studio-button studio-button-primary mt-4">Start focused practice</Link></div>}
          {Array.isArray(finalFeedback.questionBreakdown) && finalFeedback.questionBreakdown.length > 0 && <section className="mt-6"><div className="studio-eyebrow">Question by question</div><h2 className="mt-2 text-xl font-black">What happened in each part</h2><div className="mt-4 space-y-3">{finalFeedback.questionBreakdown.map((item, index) => {
            const saved = (session.answers || []).find((entry) => Number(entry.questionNumber) === Number(item.questionNumber));
            return <details key={`${item.questionNumber}-${index}`} className="studio-card-raised p-4"><summary className="flex cursor-pointer list-none items-center justify-between gap-3"><span className="font-bold">Q{item.questionNumber}: {item.title || currentQuestionLabel(session, item.questionNumber)}</span><span className="studio-pill">{Number(item.score || 0)}/100</span></summary><p className="mt-3 text-sm leading-6 studio-muted">{item.feedback || 'See the overall feedback above.'}</p>{item.evidence && <p className="mt-3 text-sm leading-6"><b>Evidence:</b> {item.evidence}</p>}{item.gap && <p className="mt-2 text-sm leading-6 studio-muted"><b>Gap to work on:</b> {item.gap}</p>}{item.improvedAnswer && <div className="mt-3 rounded-xl border border-[var(--line)] p-4"><div className="text-xs font-black uppercase tracking-wide studio-muted">Example of a stronger answer</div><p className="mt-2 whitespace-pre-line text-sm leading-6">{item.improvedAnswer}</p></div>}{item.practiceDrill && <p className="mt-3 text-sm leading-6"><b>Practice drill:</b> {item.practiceDrill}</p>}{item.answerRubric && <div className="mt-4 rounded-xl border border-[var(--line)] p-3"><div className="text-[10px] font-black uppercase tracking-wide studio-muted">Evidence-based answer rubric</div><div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 sm:grid-cols-3">{answerRubricDimensions.filter(([, key]) => item.answerRubric[key] !== null && item.answerRubric[key] !== undefined).map(([label, key]) => <div key={key} className="flex items-center justify-between gap-2 text-xs"><span className="studio-muted">{label}</span><b>{Number(item.answerRubric[key])}/100</b></div>)}</div><p className="mt-2 text-[10px] studio-muted">Scores reflect the answer’s evidence and reasoning, not its length.</p></div>}{saved?.code && <pre className="mt-3 max-h-56 overflow-auto rounded-xl bg-[#101512] p-4 text-xs leading-5 text-white">{saved.code}</pre>}{saved?.explanation && <p className="mt-3 text-xs studio-muted">Your explanation: {saved.explanation}</p>}{saved?.isVoiceAnswer && saved.communicationMetrics && <div className="mt-3 rounded-xl border border-[var(--line)] p-4"><div className="text-xs font-black uppercase tracking-wide studio-muted">Voice self-review · browser estimate</div><div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4"><div><div className="text-[10px] font-bold uppercase studio-muted">Words</div><div className="mt-1 text-sm font-black">{saved.communicationMetrics.wordCount}</div></div><div><div className="text-[10px] font-bold uppercase studio-muted">Common fillers</div><div className="mt-1 text-sm font-black">{saved.communicationMetrics.fillerCount} · {saved.communicationMetrics.fillersPer100Words}/100 words</div></div><div><div className="text-[10px] font-bold uppercase studio-muted">Repeated words</div><div className="mt-1 text-sm font-black">{saved.communicationMetrics.repeatedWordCount}</div></div><div><div className="text-[10px] font-bold uppercase studio-muted">Speech pace</div><div className="mt-1 text-sm font-black">{saved.communicationMetrics.estimatedWordsPerMinute === null ? 'Unavailable' : `${saved.communicationMetrics.estimatedWordsPerMinute} words/min`}</div></div></div>{saved.communicationMetrics.structureSignals && <div className="mt-3 flex flex-wrap gap-2">{Object.entries(saved.communicationMetrics.structureSignals).map(([key, present]) => <span key={key} className="studio-pill">{present ? '✓' : '○'} {key}</span>)}</div>}<p className="mt-3 text-[10px] leading-4 studio-muted">No audio was saved. Speech pace is estimated from browser speech-activity events; missing timing is left blank. These counts are for your review and do not affect your score.</p></div>}{(saved?.diagram?.nodes?.length > 0 || saved?.diagram?.annotation) && <div className="mt-3 rounded-xl border border-[var(--line)] p-4"><div className="text-xs font-black uppercase tracking-wide studio-muted">Your submitted architecture</div>{saved.diagram.nodes?.length > 0 && <p className="mt-2 text-sm leading-6"><b>Components:</b> {saved.diagram.nodes.map((node) => node.label).join(', ')}</p>}{saved.diagram.edges?.length > 0 && <p className="mt-2 text-sm leading-6"><b>Connections:</b> {saved.diagram.edges.map((edge) => `${saved.diagram.nodes.find((node) => node.id === edge.from)?.label || 'Unknown'} → ${saved.diagram.nodes.find((node) => node.id === edge.to)?.label || 'Unknown'}`).join('; ')}</p>}{saved.diagram.annotation && <p className="mt-2 text-sm leading-6 studio-muted">{saved.diagram.annotation}</p>}</div>}</details>;
          })}</div></section>}
          {finalFeedback.detailedEvaluation && <div className="mt-5 rounded-2xl border border-[var(--line)] p-5"><div className="flex items-center gap-2 text-sm font-black"><FiZap className="text-[#789c2d]"/> Coach’s review</div><p className="mt-3 whitespace-pre-line text-sm leading-7 studio-muted">{finalFeedback.detailedEvaluation}</p></div>}
          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap"><Link to={practiceUrl} className="studio-button studio-button-primary">Practice this role again</Link><Link to="/interviews/new" className="studio-button studio-button-quiet">Try another round</Link><Link to="/analytics" className="studio-button studio-button-quiet">See your progress</Link><button type="button" onClick={() => exportScorecard(score, finalFeedback)} className="studio-button studio-button-quiet"><FiDownload/> Download scorecard</button></div>
        </div>
      </section>
    </main>;
  }

  const revealedHints = Number(currentQuestionEntry?.hintsRevealed) || 0;

  return <main className="studio-container studio-page-enter py-7 sm:py-10">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><Link to="/interviews" className="inline-flex items-center gap-2 text-sm font-bold studio-muted"><FiArrowLeft/> Sessions</Link><div className="flex items-center gap-2"><span className="studio-pill"><FiClock/> {formatTime(elapsed)}</span><span className="studio-pill">{session.difficulty}</span></div></div>
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_290px] lg:items-start">
      <section className="studio-card overflow-hidden">
        <div className="border-b border-[var(--line)] px-5 py-5 sm:px-8"><div className="flex min-w-0 items-start justify-between gap-3"><div className="min-w-0"><div className="studio-eyebrow">{session.interviewType === 'Coding' ? 'DSA coding round' : `${session.interviewType} round`}</div><h1 className="mt-2 break-words text-xl font-black sm:text-2xl">{session.role}</h1></div><div className="shrink-0 text-right"><div className="text-xs font-bold studio-muted">{session.interviewType === 'Coding' ? 'CHALLENGE' : 'QUESTION'}</div><div className="mt-1 text-lg font-black">{session.currentQuestionNumber}<span className="font-medium studio-muted"> / {session.totalQuestions}</span></div></div></div><div className="mt-5 h-1.5 rounded-full bg-[var(--line)]"><div className="h-full rounded-full bg-[#a8d64d] transition-all" style={{ width: `${progress}%` }}/></div></div>
        {error && <div role="alert" className="mx-5 mt-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200 sm:mx-8">{error}</div>}
        {session.interviewType === 'Coding' && codingChallenge ? <div className="grid gap-0 xl:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
          <div className="border-b border-[var(--line)] p-5 sm:p-7 xl:border-b-0 xl:border-r">
            <div className="studio-eyebrow">{codingChallenge.topic}</div><h2 className="mt-2 break-words text-2xl font-black tracking-tight">{codingChallenge.title}</h2><p className="mt-4 break-words text-sm leading-7 studio-muted">{codingChallenge.prompt}</p>
            <div className="mt-5"><div className="text-xs font-black uppercase tracking-wider">Constraints</div><ul className="mt-2 list-disc space-y-1 pl-5 text-xs leading-5 studio-muted">{codingChallenge.constraints.map((constraint) => <li key={constraint}>{constraint}</li>)}</ul></div>
            <div className="mt-5"><div className="text-xs font-black uppercase tracking-wider">Public examples</div><div className="mt-2 space-y-2">{codingChallenge.examples.map((item, index) => <div key={index} className="rounded-xl bg-[var(--surface-raised)] p-3 font-mono text-[11px] leading-5"><div><span className="font-bold studio-muted">Input </span>{JSON.stringify(item.input)}</div><div><span className="font-bold studio-muted">Output </span>{JSON.stringify(item.output)}</div></div>)}</div></div>
            <div className="mt-5 rounded-xl border border-[var(--line)] p-4"><div className="flex flex-wrap items-center justify-between gap-3"><div className="flex items-center gap-2 text-sm font-black"><FiHelpCircle className="text-[#789c2d]"/> Stuck? Use a hint</div><button type="button" onClick={revealHint} disabled={revealingHint || revealedHints >= (codingChallenge.totalHints || codingChallenge.hints.length)} className="studio-button studio-button-quiet min-h-9 px-3 text-xs">{revealingHint ? 'Loading…' : `Reveal hint ${Math.min(revealedHints + 1, codingChallenge.hints.length)} of ${codingChallenge.hints.length}`}</button></div>{revealedHints > 0 && <ol className="mt-3 space-y-2 text-xs leading-5 studio-muted">{codingChallenge.hints.slice(0, revealedHints).map((hint, index) => <li key={index}><b>Hint {index + 1}.</b> {hint}</li>)}</ol>}</div>
          </div>
          <form onSubmit={submit} className="space-y-4 p-4 sm:p-6">
            <CodingWorkspace challenge={codingChallenge} code={code} onCodeChange={setCode} onRunResult={handleRunResult} sampleTests={sampleTests}/>
            <label className="block"><span className="mb-2 block text-sm font-bold">Explain your approach</span><textarea className="studio-input min-h-28 resize-y text-sm leading-6" value={explanation} onChange={(event) => setExplanation(event.target.value)} maxLength={4000} placeholder="Describe your approach, complexity, and one edge case you considered."/><span className="mt-1 block text-right text-[10px] studio-muted">{explanation.length}/4,000</span></label>
            <div className="flex flex-col gap-3 border-t border-[var(--line)] pt-4 sm:flex-row sm:items-center sm:justify-between"><p className="text-[11px] leading-5 studio-muted">Draft saves in this browser. If Groq is configured, your submitted code and explanation are included in the final AI review.</p><button className="studio-button studio-button-primary shrink-0" disabled={submitting || !code.trim() || !explanation.trim()}>{submitting ? 'Reviewing solution…' : <>Submit solution <FiSend/></>}</button></div>
          </form>
        </div> : <div className="grid gap-5 p-5 sm:p-8 lg:grid-cols-[minmax(0,1fr)_240px] lg:p-10"><div><div className="studio-eyebrow">Take a breath, then answer in your own words</div><div className="mt-5 flex min-h-36 flex-col items-start gap-4"><div className="break-words text-2xl font-bold leading-relaxed tracking-tight sm:text-3xl">{currentQuestion || 'Your next question is being prepared…'}</div>{currentQuestion && <button type="button" onClick={() => isSpeaking ? stopSpeaking() : speak(currentQuestion)} disabled={!speechOutputSupported} className="studio-button studio-button-quiet min-h-9 px-3 text-xs" aria-label={isSpeaking ? 'Stop question audio' : 'Read question aloud'} title={speechOutputSupported ? undefined : 'Text-to-speech is not supported in this browser'}>{isSpeaking ? <FiVolumeX/> : <FiVolume2/>}{isSpeaking ? 'Stop audio' : 'Read question aloud'}</button>}</div>{!speechOutputSupported && <p className="mt-2 text-xs studio-muted">Read-aloud is unavailable here. The question and text answer are ready.</p>}{(speechError || speechOutputError) && <p role="status" className="mt-3 text-sm text-amber-700 dark:text-amber-300">{speechError || speechOutputError}</p>}{isListening && <p role="status" aria-live="polite" className="mt-3 text-sm text-[#789c2d]">Listening… {interimTranscript || transcript || 'Speak your answer.'}</p>}{session.interviewType === 'System Design' ? <form className="mt-7" onSubmit={submit}><div className="mb-3 flex items-center justify-between gap-3"><div className="min-w-0"><div className="text-sm font-black">Design canvas</div><p className="mt-1 text-xs studio-muted">Use the sections as a map. You can write in any order.</p></div><span className="studio-pill shrink-0 whitespace-nowrap">Auto-saved</span></div><div className="grid gap-3 sm:grid-cols-2">{designFields.map((field) => <label className="block" key={field.key}><span className="mb-1 block text-xs font-extrabold">{field.title}</span><textarea className="studio-input min-h-28 resize-y text-sm leading-6" value={design[field.key]} onChange={(event) => setDesign((current) => ({ ...current, [field.key]: event.target.value }))} maxLength={2500} placeholder={field.hint}/></label>)}</div><ArchitectureCanvas value={design.diagram} onChange={(diagram) => setDesign((current) => ({ ...current, diagram }))}/><div className="mt-3 flex justify-end"><button className="studio-button studio-button-primary" disabled={submitting || !designHasContent}>{submitting ? 'Thinking through your design…' : <>Share design <FiSend/></>}</button></div></form> : <form className="mt-7" onSubmit={submit}><label htmlFor="interview-answer" className="mb-2 block text-sm font-bold">Your answer</label><textarea ref={answerRef} id="interview-answer" className="studio-input min-h-48 resize-y leading-7" value={answer} onChange={(event) => setAnswer(event.target.value)} maxLength={12000} placeholder="Structure your thinking. You can type or dictate your answer…"/><div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"><button type="button" onClick={() => isListening ? stopListening() : startListening()} className="studio-button studio-button-quiet self-start"><span className={`grid h-6 w-6 place-items-center rounded-full ${isListening ? 'bg-red-100 text-red-700' : 'bg-[var(--line)]'}`}>{isListening ? <FiMicOff/> : <FiMic/>}</span>{isListening ? 'Stop dictation' : 'Answer by voice'}</button><div className="flex items-center justify-between gap-3 sm:justify-end"><span className="text-xs studio-muted">{answer.length.toLocaleString()} / 12,000</span><button className="studio-button studio-button-primary" disabled={submitting || !answer.trim()}>{submitting ? 'Thinking…' : <>Submit answer <FiSend/></>}</button></div></div></form>}</div><aside className="studio-card-raised h-fit p-4"><div className="studio-eyebrow">A quick answer structure</div><ol className="mt-4 space-y-3 text-sm">{['Set the context', 'Explain your thinking', 'Share the result'].map((step, index) => <li className="flex items-center gap-3" key={step}><span className="grid h-7 w-7 place-items-center rounded-full bg-[var(--line)] text-xs font-black">{index + 1}</span><span className="font-semibold">{step}</span></li>)}</ol><div className="mt-4 border-t border-[var(--line)] pt-3 text-xs leading-5 studio-muted">Your next follow-up uses what you said here. Draft your reasoning before you polish it.</div></aside></div>}
      </section>
      <aside className="space-y-4"><section className="studio-card p-5"><div className="flex items-center gap-2 text-sm font-black"><FiTarget className="text-[#789c2d]"/> Round details</div><dl className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-3"><dt className="shrink-0 studio-muted">Format</dt><dd className="min-w-0 text-right font-bold">{session.interviewType === 'Coding' ? 'DSA coding' : session.interviewType}</dd></div><div className="flex justify-between gap-3"><dt className="shrink-0 studio-muted">Level</dt><dd className="min-w-0 text-right font-bold">{session.difficulty}</dd></div>{session.targetCompany && <div className="flex min-w-0 justify-between gap-3"><dt className="shrink-0 studio-muted">Company</dt><dd className="min-w-0 break-words text-right font-bold">{session.targetCompany}</dd></div>}{session.interviewType === 'Coding' && <div className="flex justify-between gap-3"><dt className="shrink-0 studio-muted">Language</dt><dd className="min-w-0 text-right font-bold">JavaScript</dd></div>}</dl></section><section className="studio-card p-5"><div className="studio-eyebrow">Your progress</div><div className="mt-3 flex items-center gap-2 text-sm font-black"><FiCheckCircle className="text-[#789c2d]"/>{Math.max(0, session.currentQuestionNumber - 1)} completed</div><p className="mt-2 text-xs leading-5 studio-muted">Each answer is saved, so you can leave and continue this round later.</p></section>{(session.topicLedger || []).length > 0 && <section className="studio-card p-5"><div className="studio-eyebrow">Topic coverage</div><p className="mt-2 text-xs leading-5 studio-muted">A running record of the areas explored in this round.</p><div className="mt-3 flex flex-wrap gap-2">{[...new Set(session.topicLedger.map((item) => item.label).filter(Boolean))].map((label) => <span className="studio-pill" key={label}>{label}</span>)}</div></section>}</aside>
    </div>
  </main>;
}

function currentQuestionLabel(session, questionNumber) {
  return (session.questions || []).find((item) => Number(item.questionNumber) === Number(questionNumber))?.question || 'Interview question';
}
