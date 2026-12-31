import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { FiArrowUpRight, FiCheck } from 'react-icons/fi';
import { useAuth } from '../hooks/useAuth.js';

const GoogleMark = () => <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.75 7.18l7.73 6C44.42 37.11 46.98 31.32 46.98 24.55z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 019.75 24c0-1.59.28-3.13.78-4.59l-7.98-6.19A23.97 23.97 0 000 24c0 3.89.93 7.56 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.91 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48z"/></svg>;

export default function Login() {
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const api = import.meta.env.VITE_API_URL || 'http://localhost:5002/api';

  const submit = async (event) => {
    event.preventDefault(); setError(''); setLoading(true);
    try { await login(form.email, form.password); navigate('/dashboard'); }
    catch (err) { setError(err.response?.data?.message || 'We couldn’t sign you in. Check your details and try again.'); }
    finally { setLoading(false); }
  };

  return <main className="studio-container studio-auth-page studio-page-enter flex w-full">
    <div className="mx-auto grid w-full max-w-4xl overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--surface)] shadow-[0_28px_80px_-48px_rgba(24,35,29,.36)] md:grid-cols-[.9fr_1.1fr]">
      <section className="relative hidden min-h-[520px] flex-col justify-between overflow-hidden bg-[#1e2923] p-8 text-white md:flex lg:p-10"><div className="absolute -right-20 -top-20 h-72 w-72 rounded-full border border-white/10"/><div className="absolute -right-8 -top-8 h-48 w-48 rounded-full border border-white/10"/><div className="relative"><div className="studio-eyebrow text-[#c7f36b]">Interview Studio</div><h1 className="mt-7 max-w-sm text-3xl font-black leading-[1.08] lg:text-4xl">Walk in with a plan.</h1><p className="mt-5 max-w-sm leading-7 text-white/65">Practice the questions that matter, then turn every answer into your next improvement.</p></div><div className="relative space-y-3">{['Practice on your schedule', 'Get feedback you can act on', 'See your progress take shape'].map((item) => <p key={item} className="flex items-center gap-3 text-sm font-semibold text-white/85"><span className="grid h-7 w-7 place-items-center rounded-full bg-[#c7f36b] text-[#1e2923]"><FiCheck /></span>{item}</p>)}</div><span className="studio-eyebrow relative text-white/35">A better kind of preparation</span></section>
      <section className="p-5 sm:p-8 lg:p-10"><div className="mx-auto w-full max-w-sm"><div className="studio-eyebrow">Your next round starts here</div><h2 className="mt-3 text-3xl font-black tracking-tight">Welcome back</h2><p className="mt-2 text-sm studio-muted">Sign in to continue where you left off.</p>
        {(params.get('error') === 'oauth_failed' || params.get('error') === 'auth_failed') && <div role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">Google sign-in didn’t finish. Please try again.</div>}
        {error && <div role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
        <form className="mt-5 space-y-3 sm:mt-7 sm:space-y-4" onSubmit={submit}>
          <label className="block"><span className="mb-1 block text-sm font-bold sm:mb-2">Email address</span><input className="studio-input" type="email" autoComplete="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@example.com"/></label>
          <label className="block"><span className="mb-1 block text-sm font-bold sm:mb-2">Password</span><input className="studio-input" type="password" autoComplete="current-password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="Your password"/></label>
          <button className="studio-button studio-button-primary mt-2 w-full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'} <FiArrowUpRight /></button>
        </form>
        <div className="my-4 flex items-center gap-3 sm:my-6"><span className="h-px flex-1 bg-[var(--line)]"/><span className="text-xs font-semibold studio-muted">OR</span><span className="h-px flex-1 bg-[var(--line)]"/></div>
        <a href={`${api}/auth/google`} className="studio-button studio-button-quiet w-full"><GoogleMark/> Continue with Google</a>
        <p className="mt-5 text-center text-sm studio-muted sm:mt-7">New to Interview Studio? <Link className="font-extrabold text-[var(--ink)] underline decoration-[#b8dc69] decoration-2 underline-offset-4" to="/register">Create an account</Link></p>
      </div></section>
    </div>
  </main>;
}
