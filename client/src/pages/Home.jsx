import { Link } from 'react-router-dom';
import { FiArrowDownRight, FiArrowUpRight, FiCheck, FiClock, FiMessageSquare, FiMic, FiTarget, FiZap } from 'react-icons/fi';
import { useAuth } from '../hooks/useAuth.js';

const steps = [
  { number: '01', title: 'Set the scene', body: 'Pick the role, level, and interview style you want to rehearse.' },
  { number: '02', title: 'Think out loud', body: 'Answer one question at a time. Follow-ups adapt to what you say.' },
  { number: '03', title: 'Leave with a plan', body: 'Get a scorecard that turns the session into your next practice move.' },
];

const Home = () => {
  const { isAuthenticated } = useAuth();
  const destination = isAuthenticated ? '/dashboard' : '/register';
  const actionLabel = isAuthenticated ? 'Open your studio' : 'Start practicing';

  return (
    <div className="studio-page-enter">
      <section className="relative overflow-hidden border-b border-[var(--line)]">
        <div className="absolute inset-0 soft-grid opacity-40" aria-hidden="true" />
        <div className="studio-container relative grid grid-cols-1 gap-12 py-14 sm:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,.95fr)] lg:items-center lg:gap-16 lg:py-24">
          <div className="max-w-[620px] min-w-0">
            <div className="mb-7 inline-flex items-center gap-2 rounded-full border border-[var(--line)] bg-[var(--surface)] px-3 py-2 text-[11px] font-extrabold uppercase tracking-[.13em] text-[var(--muted)]">
              <span className="h-2 w-2 rounded-full bg-[#8fbc3e]" /> A practice space for your next move
            </div>
            <h1 className="max-w-[680px] min-w-0 break-words text-[clamp(2.5rem,7.8vw,6rem)] font-black leading-[.98] tracking-[-.075em]">
              Be ready for the <span className="hero-highlight">real thing</span>.
            </h1>
            <p className="mt-7 max-w-[530px] text-base leading-7 text-[var(--muted)] sm:text-lg sm:leading-8">
              Rehearse the hard questions in a calm, private room. Get thoughtful follow-ups and useful feedback after every round.
            </p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row">
              <Link to={destination} className="studio-button studio-button-primary min-h-[52px] px-6">{actionLabel}<FiArrowUpRight size={17} /></Link>
              <a href="#how-it-works" className="studio-button studio-button-quiet min-h-[52px] px-6">See how it works<FiArrowDownRight size={16} /></a>
            </div>
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-xs font-bold text-[var(--muted)]">
              <span className="inline-flex items-center gap-2"><FiClock size={15} /> 10–20 min rounds</span>
              <span className="inline-flex items-center gap-2"><FiMessageSquare size={15} /> Adaptive follow-ups</span>
              <span className="inline-flex items-center gap-2"><FiMic size={15} /> Voice or text</span>
            </div>
          </div>

          <div className="relative mx-auto min-w-0 w-full max-w-[520px] lg:mr-0">
            <div className="absolute -right-5 -top-6 h-32 w-32 rounded-full bg-[#d9efaa] blur-3xl dark:bg-[#8da948]/20" aria-hidden="true" />
            <div className="studio-card relative overflow-hidden p-4 shadow-[0_30px_90px_-50px_rgba(22,35,26,.42)] sm:p-6">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-4">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-[14px] bg-[#e9f1d8] text-[#52732d] dark:bg-[#314327] dark:text-[#c7f36b]"><FiTarget size={19} /></div>
                  <div className="min-w-0"><p className="text-sm font-extrabold">Practice room</p><p className="mt-0.5 break-words text-[11px] text-[var(--muted)]">Full-stack engineer · Intermediate</p></div>
                </div>
                <span className="studio-pill border-[#dce8c9] text-[#65823d] dark:border-[#465c31] dark:text-[#c7f36b]"><span className="h-1.5 w-1.5 rounded-full bg-[#94c84c]" /> LIVE</span>
              </div>
              <div className="py-8 sm:px-3">
                <p className="studio-eyebrow">Question 03 <span className="mx-1 text-[#9aa59c]">/</span> 07</p>
                <h2 className="mt-3 text-[clamp(1.45rem,3vw,2rem)] font-extrabold leading-tight tracking-[-.04em]">Tell me about a technical decision you changed your mind about.</h2>
                <p className="mt-3 text-sm leading-6 text-[var(--muted)]">Walk me through what you learned and how it changed your approach.</p>
                <div className="mt-6 rounded-2xl border border-[var(--line)] bg-[var(--canvas)] p-4">
                  <div className="flex items-center justify-between text-[11px] font-bold text-[var(--muted)]"><span>Your response</span><span>01:24</span></div>
                  <div className="mt-4 flex h-9 items-center gap-1.5" aria-hidden="true">
                    {[18, 30, 23, 40, 28, 50, 34, 24, 42, 31, 53, 35, 22, 38, 27, 44, 30, 19, 40, 25, 35, 23, 48, 29, 19, 34, 24, 42].map((height, index) => <span key={index} className={`w-1 flex-1 rounded-full ${index < 17 ? 'bg-[#89a84a]' : 'bg-[var(--line)]'}`} style={{ height: `${height}px` }} />)}
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="text-xs font-semibold text-[var(--muted)]">Mic ready · or type your answer</span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1b2821] text-white dark:bg-[#c7f36b] dark:text-[#1b2821]"><FiArrowUpRight size={17} /></span>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-t border-[var(--line)] pt-4 text-[11px] font-bold text-[var(--muted)]"><span>One question at a time</span><span className="inline-flex items-center gap-1.5"><FiZap size={13} className="text-[#89a84a]" /> Built to get better with you</span></div>
            </div>
            <div className="studio-card absolute -bottom-7 -left-4 hidden items-center gap-3 px-4 py-3 shadow-xl sm:flex">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#eaf3d7] text-[#4f6b2c] dark:bg-[#334524] dark:text-[#c7f36b]"><FiCheck size={17} /></span>
              <span><b className="block text-xs">A clear next step</b><small className="mt-1 block text-[10px] text-[var(--muted)]">Feedback you can actually use</small></span>
            </div>
          </div>
        </div>
      </section>

      <section id="how-it-works" className="studio-container py-16 sm:py-24">
        <div className="mb-10 grid gap-5 sm:grid-cols-[1fr_.75fr] sm:items-end">
          <div><p className="studio-eyebrow">A small loop. Real progress.</p><h2 className="mt-3 max-w-xl text-3xl font-black tracking-[-.055em] sm:text-5xl">Good interviews come from good reps.</h2></div>
          <p className="max-w-md text-sm leading-6 text-[var(--muted)] sm:justify-self-end">Practice in private, learn from each answer, and walk into the next conversation with more clarity.</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {steps.map((step) => <article key={step.number} className="studio-card group p-6 transition hover:-translate-y-1 sm:p-7">
            <p className="text-xs font-black tracking-[.16em] text-[#7b963e]">{step.number}</p>
            <h3 className="mt-8 text-xl font-extrabold tracking-[-.035em]">{step.title}</h3>
            <p className="mt-2 text-sm leading-6 text-[var(--muted)]">{step.body}</p>
          </article>)}
        </div>
      </section>

      <section className="studio-container pb-16 sm:pb-24">
        <div className="relative overflow-hidden rounded-[28px] bg-[#17231b] px-6 py-10 text-white sm:px-10 sm:py-14">
          <div className="absolute -right-16 -top-20 h-64 w-64 rounded-full border-[38px] border-[#c7f36b]/10" aria-hidden="true" />
          <div className="relative flex flex-col gap-7 sm:flex-row sm:items-center sm:justify-between">
            <div><p className="text-[11px] font-extrabold uppercase tracking-[.16em] text-[#c7f36b]">Your next round starts here</p><h2 className="mt-3 max-w-xl text-3xl font-black tracking-[-.05em] sm:text-4xl">Turn “I hope I’m ready” into “I’ve done this before.”</h2></div>
            <Link to={destination} className="studio-button studio-button-primary shrink-0">{actionLabel}<FiArrowUpRight size={17} /></Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Home;
