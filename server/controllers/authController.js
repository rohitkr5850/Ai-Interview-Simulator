import bcrypt from 'bcryptjs';
import { UniqueConstraintError } from 'sequelize';
import User from '../models/User.js';
import { createAuthSession, rotateAuthSession, revokeAllAuthSessions, revokeAuthSession } from '../services/authSessionService.js';
import { authCookieNames, clearAuthCookies, readAuthCookie, setAuthCookies } from '../config/authCookies.js';

const publicUser = (user) => ({
  id: user.id,
  name: user.name,
  email: user.email,
  role: user.role,
  experienceLevel: user.experienceLevel,
});

const frontendBaseUrl = () => String(process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')[0]
  .trim()
  .replace(/\/+$/, '');

export const googleAuth = (req, res, next) => {
  if (!process.env.GOOGLE_CLIENT_ID || !process.env.GOOGLE_CLIENT_SECRET) {
    return res.status(503).json({ success: false, message: 'Google sign-in is not configured yet.' });
  }
  return next();
};

export const googleCallback = async (req, res) => {
  if (!req.user) return res.redirect(`${frontendBaseUrl()}/login?error=oauth_failed`);
  try {
    const session = await createAuthSession(req.user.id);
    setAuthCookies(res, session);
    return res.redirect(`${frontendBaseUrl()}/auth/callback`);
  } catch {
    return res.redirect(`${frontendBaseUrl()}/login?error=auth_failed`);
  }
};

export const register = async (req, res, next) => {
  try {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = String(req.body.role || 'MERN').trim().slice(0, 80);
    const experienceLevel = String(req.body.experienceLevel || 'Beginner');

    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters.' });
    }
    if (!role || role.length > 80) {
      return res.status(400).json({ success: false, message: 'Role must be between 1 and 80 characters.' });
    }
    if (!/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(email) || email.length > 320) {
      return res.status(400).json({ success: false, message: 'Enter a valid email address.' });
    }
    if (password.length < 8 || password.length > 128) {
      return res.status(400).json({ success: false, message: 'Password must be between 8 and 128 characters.' });
    }
    if (!['Beginner', 'Intermediate', 'Advanced'].includes(experienceLevel)) {
      return res.status(400).json({ success: false, message: 'Select a valid experience level.' });
    }

    if (await User.findOne({ where: { email }, attributes: ['id'] })) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }

    const user = await User.create({
      name,
      email,
      password: await bcrypt.hash(password, 12),
      role,
      experienceLevel,
    });
    setAuthCookies(res, await createAuthSession(user.id));
    return res.status(201).json({ success: true, user: publicUser(user) });
  } catch (error) {
    if (error instanceof UniqueConstraintError) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }
    return next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const user = await User.findOne({ where: { email } });
    if (!user?.password || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Email or password is incorrect.' });
    }
    setAuthCookies(res, await createAuthSession(user.id));
    return res.json({ success: true, user: publicUser(user) });
  } catch (error) {
    return next(error);
  }
};

export const getMe = async (req, res) => {
  res.json({ success: true, user: publicUser(req.user) });
};

export const updateProfile = async (req, res, next) => {
  try {
    const name = String(req.body.name ?? req.user.name).trim();
    const role = String(req.body.role ?? req.user.role).trim().slice(0, 80);
    const experienceLevel = String(req.body.experienceLevel ?? req.user.experienceLevel);
    if (name.length < 2 || name.length > 80) {
      return res.status(400).json({ success: false, message: 'Name must be between 2 and 80 characters.' });
    }
    if (!role || role.length > 80) {
      return res.status(400).json({ success: false, message: 'Role must be between 1 and 80 characters.' });
    }
    if (!['Beginner', 'Intermediate', 'Advanced'].includes(experienceLevel)) {
      return res.status(400).json({ success: false, message: 'Select a valid experience level.' });
    }
    await req.user.update({ name, role, experienceLevel });
    return res.json({ success: true, user: publicUser(req.user) });
  } catch (error) {
    return next(error);
  }
};


export const refreshSession = async (req, res, next) => {
  try {
    const rotated = await rotateAuthSession(readAuthCookie(req, authCookieNames.refresh));
    if (!rotated.ok) {
      clearAuthCookies(res);
      return res.status(401).json({ success: false, message: 'Your sign-in session expired. Please sign in again.' });
    }
    setAuthCookies(res, rotated);
    return res.json({ success: true, user: publicUser(rotated.user) });
  } catch (error) {
    return next(error);
  }
};

export const logout = async (req, res, next) => {
  try {
    await revokeAuthSession(readAuthCookie(req, authCookieNames.refresh));
    clearAuthCookies(res);
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
};

export const logoutAll = async (req, res, next) => {
  try {
    await revokeAllAuthSessions(req.user.id);
    clearAuthCookies(res);
    return res.json({ success: true });
  } catch (error) {
    return next(error);
  }
};
