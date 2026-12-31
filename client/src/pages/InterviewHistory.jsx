import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiArrowUpRight, FiClock, FiPlus, FiSearch } from 'react-icons/fi';
import { interviewService } from '../services/interviewService.js';

const dateLabel = (value) => value ? new Date(value).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : 'Date unavailable';

export default function InterviewHistory() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [cursor, setCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setError('');
      try {
        const response = await interviewService.getInterviewHistory({ status: filter, search: query });
        if (!cancelled) {
          setSessions(response.sessions || []);
          setCursor(response.nextCursor || null);
          setHasMore(Boolean(response.hasMore));
        }
      } catch (err) {
        if (!cancelled) setError(err.response?.data?.message || 'Sessions could not be loaded.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    }, 220);
    return () => { cancelled = true; window.clearTimeout(timer); };
  }, [filter, query]);

  const loadMore = async () => {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    setError('');
    try {
      const response = await interviewService.getInterviewHistory({ cursor, status: filter, search: query });
      setSessions((current) => [...current, ...(response.sessions || [])]);
      setCursor(response.nextCursor || null);
      setHasMore(Boolean(response.hasMore));
    } catch (err) {
      setError(err.response?.data?.message || 'More sessions could not be loaded.');
    } finally {
      setLoadingMore(false);
    }
  };

  return <main className="studio-container studio-page-enter py-9 sm:py-14">
    <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
      <div><div className="studio-eyebrow">Your practice archive</div><h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Sessions</h1><p className="mt-2 studio-muted">Pick up a draft or revisit a completed round.</p></div>
      <Link to="/interviews/new" className="studio-button studio-button-primary"><FiPlus/> New session</Link>
    </header>
    <div className="mt-8 flex flex-col gap-3 sm:flex-row">
      <label className="relative flex-1"><FiSearch className="absolute left-4 top-1/2 -translate-y-1/2 studio-muted"/><input className="studio-input studio-input-with-icon" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search role, company or format" aria-label="Search interviews"/></label>
      <div className="grid grid-cols-3 gap-2 sm:flex sm:flex-wrap">{[['all', 'All'], ['in-progress', 'In progress'], ['completed', 'Completed']].map(([value, label]) => <button type="button" key={value} onClick={() => setFilter(value)} className={`studio-button min-w-0 px-2 text-[11px] sm:px-3 sm:text-sm ${filter === value ? 'studio-button-ink' : 'studio-button-quiet'}`}>{label}</button>)}</div>
    </div>
    {error && <div role="alert" className="mt-6 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
    {loading ? <div className="studio-card mt-6 p-10 text-center studio-muted">Loading your sessions…</div> : sessions.length ? <>
      <div className="mt-5 grid gap-4 md:grid-cols-2 xl:grid-cols-3">{sessions.map((session) => {
        const active = session.status === 'in-progress';
        const progress = session.totalQuestions ? Math.min(100, Math.round((session.currentQuestionNumber / session.totalQuestions) * 100)) : 0;
        return <article key={session.id} className="studio-card flex min-h-64 min-w-0 flex-col p-5 transition hover:-translate-y-0.5 hover:shadow-lg"><div className="flex items-start justify-between gap-3"><span className={`studio-pill ${active ? 'border-[#b6d773] text-[#617d2c]' : ''}`}>{active ? 'In progress' : 'Completed'}</span>{!active && <span className="shrink-0 text-2xl font-black">{Number(session.score || 0)}<span className="text-xs font-semibold studio-muted"> / 100</span></span>}</div><h2 className="mt-5 break-words text-xl font-black">{session.role}</h2><p className="mt-1 break-words text-xs studio-muted">{dateLabel(session.createdAt)}{session.targetCompany ? ` · ${session.targetCompany}` : ''}</p><div className="mt-4 flex flex-wrap gap-2"><span className="studio-pill">{session.interviewType}</span><span className="studio-pill">{session.difficulty}</span></div>{active && <div className="mt-5"><div className="flex justify-between gap-3 text-xs"><span className="studio-muted">Question {session.currentQuestionNumber} of {session.totalQuestions}</span><span className="shrink-0 font-bold">{progress}%</span></div><div className="score-track mt-2"><div className="score-fill" style={{ width: `${progress}%` }}/></div></div>}<Link to={`/interviews/${session.id}`} className="studio-button studio-button-quiet mt-auto w-full justify-between">{active ? 'Continue session' : 'Review feedback'} <FiArrowUpRight/></Link></article>;
      })}</div>
      {hasMore && <div className="mt-7 text-center"><button type="button" onClick={loadMore} disabled={loadingMore} className="studio-button studio-button-quiet">{loadingMore ? 'Loading…' : 'Load more sessions'}</button></div>}
    </> : <section className="studio-card mt-5 p-9 text-center sm:p-14"><div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#c7f36b]/30 text-xl"><FiClock/></div><h2 className="mt-5 text-2xl font-black">{query || filter !== 'all' ? 'No matching sessions' : 'Your first round starts here'}</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 studio-muted">{query || filter !== 'all' ? 'Try another search or clear the status filter.' : 'Create a practice brief and work through a realistic interview, one question at a time.'}</p>{!query && filter === 'all' && <Link to="/interviews/new" className="studio-button studio-button-primary mt-6">Create a session <FiArrowUpRight/></Link>}</section>}</main>;
}
