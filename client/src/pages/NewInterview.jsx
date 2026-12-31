import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiArrowLeft, FiBriefcase, FiCheck, FiChevronRight, FiClock, FiLayers, FiTarget } from 'react-icons/fi';
import { interviewService } from '../services/interviewService.js';
import { resumeService } from '../services/resumeService.js';
import { extractKnownSkills } from '../../../shared/resumeSkills.js';

const roles = ['Frontend Developer', 'Backend Developer', 'Full Stack Engineer', 'Data Analyst', 'Product Manager', 'UX Designer', 'DevOps Engineer', 'Software Engineer'];
const levels = ['Beginner', 'Intermediate', 'Advanced'];
const types = [
  { value: 'Technical', title: 'Technical', detail: 'Role knowledge, decisions and problem solving' },
  { value: 'HR', title: 'Behavioural', detail: 'Experience, teamwork and communication' },
  { value: 'Mixed', title: 'Mixed', detail: 'A balanced round with both styles' },
  { value: 'Coding', title: 'DSA coding', detail: 'Solve a problem in a code workspace with runnable examples' },
  { value: 'System Design', title: 'System design', detail: 'Clarify requirements, shape architecture and defend trade-offs' },
];

export default function NewInterview() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const requestedType = searchParams.get('type');
  const [config, setConfig] = useState({ role: 'Frontend Developer', difficulty: 'Intermediate', interviewType: ['Technical', 'HR', 'Mixed', 'Coding', 'System Design'].includes(requestedType) ? requestedType : 'Mixed', totalQuestions: requestedType === 'Coding' ? 2 : requestedType === 'System Design' ? 1 : 7, targetCompany: '', focusArea: (searchParams.get('focus') || '').slice(0, 200), jobDescription: '', resumeId: '' });
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const set = (key, value) => setConfig((current) => ({ ...current, [key]: value }));
  const selectedResume = useMemo(() => resumes.find((resume) => String(resume.id) === config.resumeId), [resumes, config.resumeId]);
  const jobSkills = useMemo(() => extractKnownSkills(config.jobDescription), [config.jobDescription]);
  const matchedSkills = jobSkills.filter((skill) => selectedResume?.skills?.includes(skill));
  const missingSkills = jobSkills.filter((skill) => !selectedResume?.skills?.includes(skill));

  useEffect(() => {
    let active = true;
    resumeService.list().then((response) => { if (active) setResumes(response.resumes || []); }).catch(() => {});
    return () => { active = false; };
  }, []);

  const submit = async (event) => {
    event.preventDefault();
    setError('');
    setLoading(true);
    try {
      const response = await interviewService.startInterview(config);
      navigate(`/interviews/${response.session.id}`);
    } catch (err) {
      setError(err.response?.data?.message || 'Could not prepare this interview. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return <main className="studio-container studio-page-enter py-9 sm:py-14">
    <Link to="/dashboard" className="inline-flex items-center gap-2 text-sm font-semibold studio-muted hover:text-[var(--ink)]"><FiArrowLeft /> Back to overview</Link>
    <div className="mt-7 grid min-w-0 gap-7 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start">
      <section className="studio-card min-w-0 p-5 sm:p-8 lg:p-10">
        <div className="studio-eyebrow">Build your practice round</div>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Make it feel like the real thing.</h1>
        <p className="mt-3 max-w-2xl leading-7 studio-muted">Shape the role, level and context. Your interviewer will use these details to make the conversation more relevant.</p>
        {error && <div role="alert" className="mt-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
        <form onSubmit={submit} className="mt-8 space-y-8">
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold">Role you’re interviewing for</span>
              <input className="studio-input" list="role-options" value={config.role} maxLength={100} onChange={(e) => set('role', e.target.value)} required placeholder="e.g. Frontend Engineer" />
              <datalist id="role-options">{roles.map((role) => <option key={role} value={role} />)}</datalist>
            </label>
            <label className="block"><span className="mb-2 block text-sm font-bold">Experience level</span><select className="studio-input" value={config.difficulty} onChange={(e) => set('difficulty', e.target.value)}>{levels.map((level) => <option key={level}>{level}</option>)}</select></label>
            <label className="block"><span className="mb-2 block text-sm font-bold">{config.interviewType === 'Coding' ? 'Coding challenges' : config.interviewType === 'System Design' ? 'Design prompts' : 'Questions in this round'}</span><select className="studio-input" value={config.totalQuestions} onChange={(e) => set('totalQuestions', Number(e.target.value))}>{(config.interviewType === 'Coding' ? [1, 2, 3] : config.interviewType === 'System Design' ? [1, 2] : [5, 7, 10]).map((count) => <option key={count} value={count}>{count} {config.interviewType === 'Coding' ? (count === 1 ? 'challenge' : 'challenges') : config.interviewType === 'System Design' ? (count === 1 ? 'design prompt' : 'design prompts') : 'questions'} · about {count * (config.interviewType === 'Coding' ? 12 : config.interviewType === 'System Design' ? 20 : 3)} min</option>)}</select></label>
          </div>
          <fieldset className="min-w-0"><legend className="mb-3 text-sm font-bold">Interview format</legend><div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">{types.map((item) => <button type="button" key={item.value} onClick={() => setConfig((current) => ({ ...current, interviewType: item.value, totalQuestions: item.value === 'Coding' ? (current.interviewType === 'Coding' ? current.totalQuestions : 2) : item.value === 'System Design' ? (current.interviewType === 'System Design' ? current.totalQuestions : 1) : (['Coding', 'System Design'].includes(current.interviewType) ? 7 : current.totalQuestions) }))} className={`min-w-0 rounded-2xl border p-4 text-left transition ${config.interviewType === item.value ? 'border-[#8ea542] bg-[#c7f36b]/15 ring-2 ring-[#c7f36b]/25' : 'border-[var(--line)] hover:border-[var(--muted)]'}`}><span className="flex items-center justify-between gap-2 font-bold">{item.title}{config.interviewType === item.value && <FiCheck className="shrink-0 text-[#56731f]" />}</span><span className="mt-2 block text-xs leading-5 studio-muted">{item.detail}</span></button>)}</div></fieldset>
          <div className="grid gap-5 sm:grid-cols-2">
            <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold">Personalize the opening question with a resume <span className="font-normal studio-muted">optional</span></span><select className="studio-input" value={config.resumeId} onChange={(e) => set('resumeId', e.target.value)} disabled={config.interviewType === 'Coding'}><option value="">No resume personalization</option>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.fileName}{resume.skills?.length ? ` · ${resume.skills.slice(0, 3).join(', ')}` : ' · no detected skills'}</option>)}</select><span className="mt-2 block text-xs studio-muted">Only detected skill names are used for the opening question. The resume text stays in your account database and is not sent to Groq.</span></label>
            <label className="block"><span className="mb-2 flex items-center gap-2 text-sm font-bold"><FiBriefcase /> Company <span className="font-normal studio-muted">optional</span></span><input className="studio-input" value={config.targetCompany} maxLength={120} onChange={(e) => set('targetCompany', e.target.value)} placeholder="e.g. Acme Labs" /></label>
            <label className="block"><span className="mb-2 flex items-center gap-2 text-sm font-bold"><FiTarget /> Focus area <span className="font-normal studio-muted">optional</span></span><input className="studio-input" value={config.focusArea} maxLength={200} onChange={(e) => set('focusArea', e.target.value)} placeholder="e.g. system design" /></label>
            <label className="block sm:col-span-2"><span className="mb-2 block text-sm font-bold">Job description or extra context <span className="font-normal studio-muted">optional</span></span><textarea className="studio-input min-h-28 resize-y" value={config.jobDescription} maxLength={4000} onChange={(e) => set('jobDescription', e.target.value)} placeholder="Paste a few key responsibilities or skills to tailor the questions." /></label>
            {selectedResume && jobSkills.length > 0 && <div className="sm:col-span-2 rounded-2xl border border-[var(--line)] bg-[var(--surface-raised)] p-4"><div className="text-sm font-bold">Resume and role keyword match</div><p className="mt-1 text-xs leading-5 studio-muted">Local comparison of known skill names only; this is not a hiring score. The pasted job text stays out of the AI prompt.</p><div className="mt-3 flex flex-wrap gap-2">{matchedSkills.map((skill) => <span className="studio-pill" key={`match-${skill}`}>In both · {skill}</span>)}{missingSkills.map((skill) => <span className="rounded-full border border-amber-300 px-2.5 py-1 text-xs font-bold text-amber-800 dark:border-amber-800 dark:text-amber-200" key={`gap-${skill}`}>Not detected · {skill}</span>)}</div></div>}
          </div>
          <div className="flex flex-col-reverse gap-3 border-t border-[var(--line)] pt-6 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs studio-muted">You can pause and return to this session later.</p><button className="studio-button studio-button-primary w-full sm:w-auto" disabled={loading || config.role.trim().length < 2}>{loading ? 'Preparing your interviewer…' : <>Start interview <FiChevronRight /></>}</button></div>
        </form>
      </section>
      <aside className="studio-card overflow-hidden p-5 sm:p-6">
        <div className="flex items-center justify-between"><span className="studio-eyebrow">Your setup</span><FiLayers className="studio-muted" /></div>
        <div className="mt-5 rounded-2xl bg-[#1e2923] p-5 text-white dark:bg-[#253229]"><div className="text-xs font-bold uppercase tracking-[.14em] text-[#c7f36b]">Practice brief</div><div className="mt-5 break-words text-2xl font-black leading-tight">{config.role || 'Your role'}</div><div className="mt-2 break-words text-sm text-white/65">{config.targetCompany || 'Open practice'} · {config.difficulty}</div><div className="mt-6 flex items-center gap-2 text-sm text-white/75"><FiClock /> {config.totalQuestions} {config.interviewType === 'Coding' ? (config.totalQuestions === 1 ? 'challenge' : 'challenges') : config.interviewType === 'System Design' ? (config.totalQuestions === 1 ? 'design prompt' : 'design prompts') : 'questions'}</div></div>
        <div className="mt-5 space-y-4 text-sm"><p className="flex gap-3"><span className="mt-0.5 text-[#6d8c2d]">01</span><span><b>One question at a time</b><span className="mt-1 block studio-muted">Think out loud and build a clear answer.</span></span></p><p className="flex gap-3"><span className="mt-0.5 text-[#6d8c2d]">02</span><span><b>{config.interviewType === 'Coding' ? 'Practice in the workspace' : config.interviewType === 'System Design' ? 'Think in layers' : 'Useful follow-ups'}</b><span className="mt-1 block studio-muted">{config.interviewType === 'Coding' ? 'Run public examples, reveal progressive hints, and explain your trade-offs.' : config.interviewType === 'System Design' ? 'Start with requirements, then explain components, data flow, scale and failure cases.' : 'The next prompt responds to what you say.'}</span></span></p><p className="flex gap-3"><span className="mt-0.5 text-[#6d8c2d]">03</span><span><b>Clear feedback</b><span className="mt-1 block studio-muted">Finish with strengths, specific gaps and a one-click path to practice them.</span></span></p></div>
      </aside>
    </div>
  </main>;
}
