import { createElement, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowRight, FiBarChart2, FiBookOpen, FiCompass, FiMessageSquare, FiPlus, FiTarget, FiTrendingUp } from 'react-icons/fi';
import { interviewService } from '../services/interviewService.js';
import { useAuth } from '../hooks/useAuth.js';

const formatDate = (value) => new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

const Dashboard = () => {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([interviewService.getInterviewHistory(), interviewService.getAnalytics()])
      .then(([historyResponse, analyticsResponse]) => {
        if (!active) return;
        setSessions(historyResponse.sessions || []);
        setAnalytics(analyticsResponse.analytics || null);
      })
      .catch((requestError) => {
        if (active) setError(requestError.response?.data?.message || 'Could not load your practice overview.');
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const completed = sessions.filter((session) => session.status === 'completed');
  const questionsPracticed = completed.reduce((total, session) => total + Number(session.totalQuestions || 0), 0);
  const inProgress = sessions.find((session) => session.status === 'in-progress');
  const trend = useMemo(() => analytics?.progressOverTime || [], [analytics]);
  const firstName = user?.name?.trim()?.split(/\s+/)[0] || 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  return (
    <div className="studio-container studio-page-enter py-8 sm:py-11">
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div><p className="studio-eyebrow">Your practice space</p><h1 className="mt-2 break-words text-3xl font-black tracking-[-.06em] sm:text-4xl">{greeting}, {firstName}.</h1><p className="mt-2 text-sm text-[var(--muted)]">A little practice today makes the real conversation feel familiar.</p></div>
        <Link to="/interviews/new" className="studio-button studio-button-primary self-start sm:self-auto"><FiPlus size={16} /> Start a session</Link>
      </div>

      {error && <div role="alert" className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700 dark:border-red-900 dark:bg-red-950/40 dark:text-red-300">{error}</div>}

      <section className="grid gap-3 min-[360px]:grid-cols-2 sm:gap-4 xl:grid-cols-5" aria-label="Practice summary">
        {[
          { label: 'Practice rounds', value: loading ? '—' : sessions.length, note: `${completed.length} completed`, icon: FiBookOpen },
          { label: 'Average score', value: loading ? '—' : `${analytics?.averageScore || 0}`, note: 'out of 100', icon: FiTarget },
          { label: 'Recent high', value: loading ? '—' : `${Math.max(0, ...completed.map((session) => Number(session.score) || 0))}`, note: 'personal best', icon: FiTrendingUp },
          { label: 'Questions practiced', value: loading ? '—' : questionsPracticed, note: 'across completed rounds', icon: FiMessageSquare },
          { label: 'Practice streak', value: loading ? '—' : `${analytics?.practiceStreakDays || 0}`, note: 'days in a row', icon: FiCompass },
        ].map(({ label, value, note, icon: Icon }) => <article key={label} className="studio-card min-w-0 p-4 sm:p-5">
          <div className="flex items-center justify-between"><p className="text-xs font-bold text-[var(--muted)]">{label}</p>{createElement(Icon, { size: 17, className: 'text-[#75933a] dark:text-[#c7f36b]' })}</div>
          <p className="mt-4 text-3xl font-black tracking-[-.06em]">{value}</p><p className="mt-1 text-xs text-[var(--muted)]">{note}</p>
        </article>)}
      </section>

      <section className="mt-5 grid gap-5 xl:grid-cols-[1.35fr_.65fr]">
        <div className="studio-card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4 sm:px-6">
            <div><p className="studio-eyebrow">Your momentum</p><h2 className="mt-1 text-lg font-extrabold tracking-tight">Score trend</h2></div>
            <Link to="/analytics" className="inline-flex items-center gap-1 text-xs font-extrabold text-[#718f3b] dark:text-[#c7f36b]">Insights <FiArrowRight size={14} /></Link>
          </div>
          {trend.length ? (
            <div className="px-5 pb-5 pt-6 sm:px-6">
              <div className="flex h-40 items-end gap-2 border-b border-[var(--line)] pb-2 sm:gap-3">
                {trend.map((point, index) => <div key={`${point.date}-${index}`} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
                  <span className="text-[10px] font-bold text-[var(--muted)] opacity-0 transition group-hover:opacity-100">{point.score}</span>
                  <div className="w-full max-w-12 rounded-t-md bg-[#dce9c6] transition hover:bg-[#c7f36b] dark:bg-[#3c4e2c] dark:hover:bg-[#c7f36b]" style={{ height: `${Math.max(8, point.score)}%` }} title={`${point.role}: ${point.score}/100`} />
                  <span className="text-[10px] font-semibold text-[var(--muted)]">{formatDate(point.date)}</span>
                </div>)}
              </div>
              <p className="mt-3 text-xs text-[var(--muted)]">A quick look at your last {trend.length} completed rounds.</p>
            </div>
          ) : (
            <div className="px-6 py-10 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#edf3df] text-[#68883a] dark:bg-[#303e29] dark:text-[#c7f36b]"><FiBarChart2 size={20} /></div><p className="mt-3 text-sm font-bold">Your score story starts here</p><p className="mt-1 text-xs text-[var(--muted)]">Complete a practice round to see your progress.</p></div>
          )}
        </div>

        <div className="flex flex-col gap-5">
          <article className="relative overflow-hidden rounded-[22px] bg-[#17231b] p-5 text-white sm:p-6">
            <div className="absolute -right-8 -top-10 h-36 w-36 rounded-full border-[24px] border-[#c7f36b]/10" aria-hidden="true" />
            <p className="relative text-[10px] font-extrabold uppercase tracking-[.17em] text-[#c7f36b]">{inProgress ? 'Pick up where you left off' : 'A fresh start'}</p>
            <h2 className="relative mt-3 break-words text-2xl font-black leading-tight tracking-[-.05em]">{inProgress ? `${inProgress.role} round` : 'Make the next round count.'}</h2>
            <p className="relative mt-2 text-xs leading-5 text-white/65">{inProgress ? `Question ${inProgress.currentQuestionNumber} of ${inProgress.totalQuestions} · ${inProgress.difficulty}` : 'Choose a role, add a job brief, and get a tailored interview.'}</p>
            <Link to={inProgress ? `/interviews/${inProgress.id}` : '/interviews/new'} className="studio-button studio-button-primary relative mt-5 min-h-10 text-xs">{inProgress ? 'Resume session' : 'Build a session'}<FiArrowRight size={15} /></Link>
          </article>

          <article className="studio-card p-5 sm:p-6">
            <div className="flex items-center gap-3"><span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eff2e8] text-[#5f7d34] dark:bg-[#2a3826] dark:text-[#c7f36b]"><FiCompass size={17} /></span><div><p className="text-sm font-extrabold">{analytics?.focusTopics?.length ? 'Your next skill loop' : 'A useful next step'}</p><p className="mt-0.5 text-[11px] text-[var(--muted)]">Based on your completed rounds</p></div></div>
            {analytics?.focusTopics?.length ? <><p className="mt-4 text-sm leading-6 text-[var(--muted)]">{analytics.focusTopics[0].topic} has appeared in your feedback more than once. Give it a focused practice round.</p><Link to={topicPracticeHref(analytics.focusTopics[0])} className="studio-button studio-button-quiet mt-4 min-h-10 w-full justify-between text-xs">Practice {analytics.focusTopics[0].topic}<FiArrowRight size={15}/></Link></> : <p className="mt-4 text-sm leading-6 text-[var(--muted)]">{completed.length ? 'Try a different interview style next time. A mixed loop helps you practice both technical reasoning and communication.' : 'Add a job description to your first session and questions will follow the role you actually want.'}</p>}
          </article>
        </div>
      </section>

      <section className="mt-8">
        <div className="mb-4 flex items-center justify-between"><div><p className="studio-eyebrow">Keep the thread going</p><h2 className="mt-1 text-xl font-extrabold tracking-tight">Recent sessions</h2></div><Link to="/interviews" className="text-xs font-extrabold text-[#718f3b] dark:text-[#c7f36b]">View all</Link></div>
        {sessions.length ? <div className="studio-card divide-y divide-[var(--line)]">
          {sessions.slice(0, 4).map((session) => <Link key={session.id} to={`/interviews/${session.id}`} className="flex min-w-0 flex-col gap-3 px-5 py-4 transition hover:bg-[var(--surface-raised)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <div className="flex min-w-0 items-center gap-3"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--canvas)] text-[#607e35] dark:text-[#c7f36b]"><FiBookOpen size={17} /></span><div className="min-w-0"><p className="break-words text-sm font-extrabold">{session.role}{session.targetCompany ? ` · ${session.targetCompany}` : ''}</p><p className="mt-1 text-[11px] text-[var(--muted)]">{session.interviewType} · {session.difficulty} · {formatDate(session.createdAt)}</p></div></div>
            <div className="flex items-center justify-between gap-4 sm:justify-end"><span className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${session.status === 'completed' ? 'bg-[#edf3df] text-[#5b7933] dark:bg-[#344327] dark:text-[#c7f36b]' : 'bg-[#f1efe6] text-[#85753f] dark:bg-[#383426] dark:text-[#e3d18a]'}`}>{session.status === 'completed' ? 'Completed' : 'In progress'}</span><span className="min-w-12 text-right text-sm font-black">{session.status === 'completed' ? `${session.score}/100` : `${session.currentQuestionNumber}/${session.totalQuestions}`}</span><FiArrowRight size={15} className="text-[var(--muted)]" /></div>
          </Link>)}
        </div> : !loading && <div className="studio-card flex flex-col items-start gap-4 p-6 sm:flex-row sm:items-center sm:justify-between"><div><p className="font-extrabold">Nothing to review yet.</p><p className="mt-1 text-sm text-[var(--muted)]">Your sessions and scorecards will show up here.</p></div><Link to="/interviews/new" className="studio-button studio-button-quiet">Start your first round<FiArrowRight size={15} /></Link></div>}
      </section>
    </div>
  );
};

export default Dashboard;

function topicPracticeHref(item) {
  const type = ['Coding', 'System Design', 'HR', 'Mixed', 'Technical'].includes(item.interviewType) ? item.interviewType : 'Technical';
  return `/interviews/new?type=${encodeURIComponent(type)}&focus=${encodeURIComponent(item.topic)}`;
}
