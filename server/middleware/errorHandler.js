import { UniqueConstraintError, ValidationError } from 'sequelize';

export const errorHandler = (error, req, res, next) => {
  if (res.headersSent) return next(error);

  const status = Number(error.status || error.statusCode) || 500;
  const safeStatus = status >= 400 && status < 600 ? status : 500;
  if (safeStatus >= 500) {
    console.error(JSON.stringify({
      level: 'error',
      event: 'request_failed',
      requestId: req.requestId || null,
      method: req.method,
      path: req.path,
      status: safeStatus,
      errorName: error.name || 'Error',
      errorCode: error.code || null,
    }));
  }

  const response = { success: false, requestId: req.requestId || null };
  if (error instanceof UniqueConstraintError) {
    return res.status(409).json({ ...response, message: 'That email address is already registered.' });
  }
  if (error instanceof ValidationError) {
    return res.status(400).json({
      ...response,
      message: error.errors.map((item) => item.message).join(' '),
    });
  }
  if (error.message === 'This origin is not allowed by CORS.') {
    return res.status(403).json({ ...response, message: 'This origin is not allowed.' });
  }

  return res.status(safeStatus).json({
    ...response,
    message: safeStatus >= 500 && process.env.NODE_ENV === 'production'
      ? 'Something went wrong. Please try again.'
      : error.message || 'Server error.',
    ...(process.env.NODE_ENV === 'development' && { stack: error.stack }),
  });
};
