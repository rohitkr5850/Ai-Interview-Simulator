export const encodeHistoryCursor = (session) => Buffer.from(JSON.stringify({
  createdAt: new Date(session.createdAt).toISOString(),
  id: Number(session.id),
})).toString('base64url');

export const decodeHistoryCursor = (value) => {
  if (!value) return null;
  if (typeof value !== 'string' || value.length > 256) return null;
  try {
    const parsed = JSON.parse(Buffer.from(value, 'base64url').toString('utf8'));
    const createdAt = new Date(parsed.createdAt);
    const id = Number(parsed.id);
    if (!Number.isFinite(createdAt.getTime()) || !Number.isSafeInteger(id) || id < 1) return null;
    return { createdAt, id };
  } catch {
    return null;
  }
};
