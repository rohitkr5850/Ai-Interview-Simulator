const ACCESS_COOKIE = 'studio_access';
const REFRESH_COOKIE = 'studio_refresh';
const ACCESS_MAX_AGE_MS = 15 * 60 * 1000;
const REFRESH_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1000;

export function authCookieOptions(maxAge) {
  const configuredSameSite = String(process.env.AUTH_COOKIE_SAME_SITE || '').toLowerCase();
  const sameSite = configuredSameSite || (process.env.NODE_ENV === 'production' ? 'none' : 'lax');
  const validSameSite = ['lax', 'strict', 'none'].includes(sameSite) ? sameSite : 'lax';
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production' || validSameSite === 'none',
    sameSite: validSameSite,
    path: '/',
    maxAge,
  };
}

export function setAuthCookies(res, session) {
  res.cookie(ACCESS_COOKIE, session.accessToken, authCookieOptions(ACCESS_MAX_AGE_MS));
  res.cookie(REFRESH_COOKIE, session.refreshToken, authCookieOptions(REFRESH_MAX_AGE_MS));
}

export function clearAuthCookies(res) {
  const options = authCookieOptions(0);
  res.clearCookie(ACCESS_COOKIE, options);
  res.clearCookie(REFRESH_COOKIE, options);
}

export function readAuthCookie(req, name) {
  const prefix = `${name}=`;
  const value = String(req.headers.cookie || '').split(';').map((part) => part.trim()).find((part) => part.startsWith(prefix))?.slice(prefix.length);
  if (!value) return null;
  try { return decodeURIComponent(value); } catch { return null; }
}

export const authCookieNames = Object.freeze({ access: ACCESS_COOKIE, refresh: REFRESH_COOKIE });
