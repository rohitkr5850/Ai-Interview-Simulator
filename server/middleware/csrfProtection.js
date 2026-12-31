const unsafeMethods = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);
const normalizeOrigin = (value) => {
  try { return new URL(value).origin; } catch { return null; }
};

export const getAllowedOrigins = () => (process.env.FRONTEND_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => normalizeOrigin(origin.trim()))
  .filter(Boolean);

export const requireTrustedOrigin = (req, res, next) => {
  if (!unsafeMethods.has(req.method)) return next();
  const origin = normalizeOrigin(req.get('origin'));
  if (!origin || !getAllowedOrigins().includes(origin)) {
    return res.status(403).json({ success: false, message: 'Request origin could not be verified.' });
  }
  return next();
};
