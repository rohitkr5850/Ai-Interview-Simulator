import { createElement, useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { FiActivity, FiArrowUpRight, FiBarChart2, FiBookOpen, FiGrid, FiLogOut, FiMenu, FiMoon, FiPlus, FiSun, FiUser, FiX } from 'react-icons/fi';
import { useAuth } from '../hooks/useAuth.js';
import { useTheme } from '../hooks/useTheme.js';

const links = [
  { to: '/dashboard', label: 'Overview', icon: FiGrid, match: '/dashboard' },
  { to: '/interviews', label: 'Sessions', icon: FiBookOpen, match: '/interviews' },
  { to: '/analytics', label: 'Insights', icon: FiBarChart2, match: '/analytics' },
];

const BrandMark = () => (
  <span className="flex h-9 w-9 items-center justify-center rounded-[13px] bg-[#17231b] text-[#c7f36b]" aria-hidden="true">
    <FiActivity size={19} strokeWidth={2.4} />
  </span>
);

const Navbar = () => {
  const { user, logout, isAuthenticated } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return undefined;
    const closeOnEscape = (event) => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);
  const handleLogout = () => {
    logout();
    closeMenu();
    navigate('/login');
  };

  return (
    <header className="site-topbar sticky top-0 z-50">
      <div className="studio-container flex h-[72px] min-w-0 items-center justify-between gap-2 sm:gap-5">
        <Link to="/" onClick={closeMenu} className="flex min-w-0 shrink-0 items-center gap-2 sm:gap-3" aria-label="Interview Studio home">
          <BrandMark />
          <span className="leading-tight">
            <span className="block text-[15px] font-black tracking-[-.04em]">INTERVIEW<span className="text-[#6c8b34] dark:text-[#c7f36b]">/</span>STUDIO</span>
            <span className="mt-1 block text-[9px] font-bold tracking-[.18em] text-[var(--muted)]">PRACTICE WITH PURPOSE</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Main navigation">
          {isAuthenticated ? links.map(({ to, label, icon: Icon, match }) => {
            const active = location.pathname === match || location.pathname.startsWith(`${match}/`);
            return (
              <NavLink key={to} to={to} className={`flex items-center gap-2 rounded-xl px-3.5 py-2.5 text-[13px] font-bold transition ${active ? 'bg-[var(--surface-raised)] text-[var(--ink)] shadow-sm' : 'text-[var(--muted)] hover:bg-[var(--surface-raised)] hover:text-[var(--ink)]'}`}>
                {createElement(Icon, { size: 15 })}{label}
              </NavLink>
            );
          }) : (
            <a href="/#how-it-works" className="rounded-xl px-3.5 py-2.5 text-[13px] font-bold text-[var(--muted)] hover:text-[var(--ink)]">How it works</a>
          )}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          <button type="button" onClick={toggleTheme} className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] text-[var(--muted)] transition hover:text-[var(--ink)]" aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}>
            {theme === 'dark' ? <FiSun size={17} /> : <FiMoon size={17} />}
          </button>
          {isAuthenticated ? (
            <>
              <Link to="/profile" className="ml-1 flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm font-bold hover:bg-[var(--surface-raised)]">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#dce9c6] text-xs font-black text-[#26391d]">{user?.name?.trim()?.[0]?.toUpperCase() || 'Y'}</span>
                <span className="max-w-28 truncate">{user?.name?.split(' ')[0] || 'Profile'}</span>
              </Link>
              <button type="button" onClick={handleLogout} className="studio-button studio-button-quiet ml-1 text-red-600 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/30" aria-label="Sign out"><FiLogOut size={15} /> Sign out</button>
              <Link to="/interviews/new" className="studio-button studio-button-primary ml-1"><FiPlus size={16} /> New session</Link>
            </>
          ) : (
            <>
              <Link to="/login" className="studio-button studio-button-quiet">Sign in</Link>
              <Link to="/register" className="studio-button studio-button-primary">Create account <FiArrowUpRight size={15} /></Link>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <button type="button" onClick={toggleTheme} className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)] text-[var(--muted)]" aria-label="Toggle theme">
            {theme === 'dark' ? <FiSun size={17} /> : <FiMoon size={17} />}
          </button>
          <button type="button" onClick={() => setMenuOpen((open) => !open)} className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--line)]" aria-label={menuOpen ? 'Close menu' : 'Open menu'} aria-expanded={menuOpen}>
            {menuOpen ? <FiX size={18} /> : <FiMenu size={18} />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div className="absolute inset-x-0 top-full max-h-[calc(100dvh-72px)] overflow-y-auto overscroll-contain border-b border-[var(--line)] bg-[var(--canvas)] p-3 shadow-xl lg:hidden">
          <nav className="studio-container flex flex-col gap-1" aria-label="Mobile navigation">
            {isAuthenticated ? (
              <>
                {links.map(({ to, label, icon: Icon }) => (
                  <NavLink key={to} to={to} onClick={closeMenu} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold ${isActive ? 'bg-[var(--surface-raised)]' : 'text-[var(--muted)]'}`}>{createElement(Icon, { size: 17 })}{label}</NavLink>
                ))}
                <NavLink to="/profile" onClick={closeMenu} className="flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-bold text-[var(--muted)]"><FiUser size={17} />Profile</NavLink>
                <Link to="/interviews/new" onClick={closeMenu} className="studio-button studio-button-primary mt-2"><FiPlus size={16} /> Start a practice</Link>
                <button type="button" onClick={handleLogout} className="flex items-center gap-3 rounded-xl px-4 py-3 text-left text-sm font-bold text-red-600"><FiLogOut size={17} />Sign out</button>
              </>
            ) : (
              <>
                <a href="/#how-it-works" onClick={closeMenu} className="rounded-xl px-4 py-3 text-sm font-bold text-[var(--muted)]">How it works</a>
                <Link to="/login" onClick={closeMenu} className="rounded-xl px-4 py-3 text-sm font-bold">Sign in</Link>
                <Link to="/register" onClick={closeMenu} className="studio-button studio-button-primary">Create account</Link>
              </>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Navbar;
