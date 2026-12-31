import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { authCookieNames, readAuthCookie } from '../config/authCookies.js';

export const protect = async (req, res, next) => {
  const bearer = req.headers.authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  const token = readAuthCookie(req, authCookieNames.access) || bearer;
  if (!token) return res.status(401).json({ success: false, message: 'Sign in to continue.' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const maxAgeSeconds = Number(process.env.JWT_ACCESS_TTL_SECONDS) || 15 * 60;
    if (decoded.iat && Date.now() / 1000 - decoded.iat > maxAgeSeconds) {
      return res.status(401).json({ success: false, message: 'Your sign-in session expired. Please sign in again.' });
    }
    req.user = await User.findByPk(decoded.id, { attributes: { exclude: ['password'] } });
    if (!req.user) return res.status(401).json({ success: false, message: 'Account not found.' });
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Your sign-in session expired. Please sign in again.' });
  }
};
