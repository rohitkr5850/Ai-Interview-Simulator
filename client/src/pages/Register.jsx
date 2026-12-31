import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiArrowUpRight } from 'react-icons/fi';
import { useAuth } from '../hooks/useAuth.js';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '', role: 'Software Engineer', experienceLevel: 'Beginner' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();
  const api = import.meta.env.VITE_API_URL || 'http://localhost:5002/api';
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const submit = async (event) => {
    event.preventDefault(); setError('');
    if (form.password.length < 8) return setError('Use at least 8 characters for your password.');
    if (form.password !== form.confirmPassword) return setError('The passwords do not match.');
    setLoading(true);
    try {
      const payload = { name: form.name, email: form.email, password: form.password, role: form.role, experienceLevel: form.experienceLevel };
      await register(payload);
      navigate('/dashboard');
    }
    catch (err) { setError(err.response?.data?.message || 'We couldn’t create your account. Please try again.'); }
    finally { setLoading(false); }
  };

  return <main className="studio-container studio-auth-page studio-page-enter flex w-full">
    <div className="mx-auto grid w-full max-w-4xl overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--surface)] shadow-[0_28px_80px_-48px_rgba(24,35,29,.36)] md:grid-cols-[.9fr_1.1fr]">
      <section className="relative hidden min-h-[560px] flex-col justify-between overflow-hidden bg-[#1e2923] p-8 text-white md:flex lg:p-10"><div className="absolute -bottom-16 -left-24 h-80 w-80 rounded-full bg-[#c7f36b]/10 blur-2xl"/><div className="relative"><div className="studio-eyebrow text-[#c7f36b]">Interview Studio</div><h1 className="mt-7 max-w-sm text-3xl font-black leading-[1.08] lg:text-4xl">Make practice count.</h1><p className="mt-5 max-w-sm leading-7 text-white/65">A focused space to rehearse, reflect and show up ready for the opportunity you want.</p></div><div className="relative rounded-2xl border border-white/10 bg-white/[.04] p-5"><div className="studio-eyebrow text-white/40">A small reminder</div><p className="mt-3 text-xl font-bold leading-snug">Every strong answer gets better with practice.</p><div className="mt-5 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full w-2/3 rounded-full bg-[#c7f36b]"/></div></div><span className="studio-eyebrow relative text-white/35">A better kind of preparation</span></section>
      <section className="p-5 sm:p-8 lg:p-10"><div className="mx-auto w-full max-w-sm"><div className="studio-eyebrow">Start with a clean slate</div><h2 className="mt-3 text-3xl font-black tracking-tight">Create your account</h2><p className="mt-2 text-sm studio-muted">Your first practice round is a few details away.</p>
        {error && <div role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</div>}
        <form className="mt-5 space-y-3 sm:mt-7 sm:space-y-4" onSubmit={submit}>
          <label className="block"><span className="mb-1 block text-sm font-bold sm:mb-2">Name</span><input className="studio-input" type="text" autoComplete="name" required minLength={2} maxLength={80} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Your name"/></label>
          <label className="block"><span className="mb-1 block text-sm font-bold sm:mb-2">Email address</span><input className="studio-input" type="email" autoComplete="email" required value={form.email} onChange={(e) => set('email', e.target.value)} placeholder="you@example.com"/></label>
          <label className="block"><span className="mb-1 block text-sm font-bold sm:mb-2">Current role</span><input className="studio-input" required maxLength={80} value={form.role} onChange={(e) => set('role', e.target.value)} placeholder="e.g. Product Designer"/></label>
          <label className="block"><span className="mb-1 block text-sm font-bold sm:mb-2">Experience level</span><select className="studio-input" value={form.experienceLevel} onChange={(e) => set('experienceLevel', e.target.value)}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>
          <label className="block"><span className="mb-1 block text-sm font-bold sm:mb-2">Password</span><input className="studio-input" type="password" autoComplete="new-password" required minLength={8} value={form.password} onChange={(e) => set('password', e.target.value)} placeholder="At least 8 characters"/></label>
          <label className="block"><span className="mb-1 block text-sm font-bold sm:mb-2">Confirm password</span><input className="studio-input" type="password" autoComplete="new-password" required value={form.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} placeholder="Enter it again"/></label>
          <button className="studio-button studio-button-primary mt-2 w-full" disabled={loading}>{loading ? 'Creating account…' : 'Create account'} <FiArrowUpRight /></button>
        </form>
        <div className="my-4 flex items-center gap-3 sm:my-6"><span className="h-px flex-1 bg-[var(--line)]"/><span className="text-xs font-semibold studio-muted">OR</span><span className="h-px flex-1 bg-[var(--line)]"/></div>
        <a href={`${api}/auth/google`} className="studio-button studio-button-quiet w-full"><svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.75 7.18l7.73 6C44.42 37.11 46.98 31.32 46.98 24.55z"/><path fill="#FBBC05" d="M10.53 28.59A14.4 14.4 0 019.75 24c0-1.59.28-3.13.78-4.59l-7.98-6.19A23.97 23.97 0 000 24c0 3.89.93 7.56 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.91 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48z"/></svg> Continue with Google</a>
        <p className="mt-5 text-center text-sm studio-muted sm:mt-7">Already have an account? <Link className="font-extrabold text-[var(--ink)] underline decoration-[#b8dc69] decoration-2 underline-offset-4" to="/login">Sign in</Link></p>
      </div></section>
    </div>
  </main>;
}
