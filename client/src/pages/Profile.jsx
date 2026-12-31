import { useEffect, useState } from 'react';
import { FiArrowUpRight, FiUser } from 'react-icons/fi';
import { useAuth } from '../hooks/useAuth.js';
import { authService } from '../services/authService.js';
import ResumeManager from '../components/ResumeManager.jsx';

export default function Profile() {
  const { user, updateUser } = useAuth();
  const [form, setForm] = useState({ name: '', role: '', experienceLevel: 'Beginner' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);
  useEffect(() => { setForm({ name: user?.name || '', role: user?.role || '', experienceLevel: user?.experienceLevel || 'Beginner' }); }, [user]);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const submit = async (event) => {
    event.preventDefault(); setError(''); setSaved(false); setLoading(true);
    try { const response = await authService.updateProfile(form); updateUser(response.user); setSaved(true); }
    catch (err) { setError(err.response?.data?.message || 'Your profile could not be updated.'); }
    finally { setLoading(false); }
  };

  return <main className="studio-container studio-page-enter py-9 sm:py-14"><div className="mx-auto w-full max-w-5xl"><div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,.75fr)_minmax(0,1.25fr)]"><aside className="studio-card bg-[#1e2923] p-6 text-white sm:p-8"><div className="grid h-14 w-14 place-items-center rounded-2xl bg-[#c7f36b] text-2xl font-black text-[#1e2923]">{user?.name?.trim()?.[0]?.toUpperCase() || <FiUser/>}</div><div className="studio-eyebrow mt-7 text-white/45">Practice profile</div><h1 className="mt-2 break-words text-3xl font-black">{user?.name || 'Your profile'}</h1><p className="mt-2 break-all text-sm text-white/60">{user?.email}</p><div className="mt-7 h-px bg-white/10"/><p className="mt-5 text-sm leading-6 text-white/65">Your role and experience help the studio prepare practice sessions that fit your goals.</p></aside><section className="studio-card p-5 sm:p-8"><div className="studio-eyebrow">Account details</div><h2 className="mt-2 text-2xl font-black">Set your practice context</h2><form onSubmit={submit} className="mt-7 space-y-5"><label className="block"><span className="mb-2 block text-sm font-bold">Name</span><input className="studio-input" autoComplete="name" required minLength={2} maxLength={80} value={form.name} onChange={(e) => set('name', e.target.value)}/></label><label className="block"><span className="mb-2 block text-sm font-bold">Email address</span><input className="studio-input opacity-70" type="email" value={user?.email || ''} readOnly/><span className="mt-2 block text-xs studio-muted">Email is linked to your sign-in and can’t be changed here.</span></label><label className="block"><span className="mb-2 block text-sm font-bold">Current role</span><input className="studio-input" required maxLength={80} value={form.role} onChange={(e) => set('role', e.target.value)} placeholder="e.g. Backend Engineer"/></label><label className="block"><span className="mb-2 block text-sm font-bold">Experience level</span><select className="studio-input" value={form.experienceLevel} onChange={(e) => set('experienceLevel', e.target.value)}><option>Beginner</option><option>Intermediate</option><option>Advanced</option></select></label>{error && <p role="alert" className="rounded-xl border border-red-300 bg-red-50 px-4 py-3 text-sm font-semibold text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-200">{error}</p>}{saved && <p role="status" className="rounded-xl border border-[#c8dca2] bg-[#f2f7e8] px-4 py-3 text-sm font-bold text-[#4d6925] dark:border-[#4c6133] dark:bg-[#25301e] dark:text-[#c7f36b]">Profile updated.</p>}<button className="studio-button studio-button-primary w-full sm:w-auto" disabled={loading}>{loading ? 'Saving…' : 'Save changes'} <FiArrowUpRight/></button></form></section></div><ResumeManager/></div></main>;
}
