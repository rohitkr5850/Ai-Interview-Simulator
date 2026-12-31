import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { authService } from '../services/authService.js';
import { useAuth } from '../hooks/useAuth.js';

export default function OAuthCallback() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { updateUser } = useAuth();
  useEffect(() => {
    let active = true;
    if (params.get('error')) {
      navigate('/login?error=oauth_failed', { replace: true });
      return undefined;
    }
    authService.getMe()
      .then((response) => {
        if (!active) return;
        updateUser(response.user);
        navigate('/dashboard', { replace: true });
      })
      .catch(() => { if (active) navigate('/login?error=auth_failed', { replace: true }); });
    return () => { active = false; };
  }, [params, navigate, updateUser]);
  return <main className="studio-container grid min-h-[50vh] place-items-center"><div className="studio-card max-w-sm p-7 text-center"><div className="mx-auto h-8 w-8 animate-spin rounded-full border-2 border-[var(--line)] border-t-[#809f3a]"/><p className="mt-4 text-sm font-semibold">Finishing your sign in…</p></div></main>;
}
