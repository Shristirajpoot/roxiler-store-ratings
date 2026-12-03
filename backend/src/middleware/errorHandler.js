function notFoundHandler(req, res) {
  res.status(404).json({
    message: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

function errorHandler(err, req, res, _next) {
  if (err.code === '23505') {
    const detail = err.detail || '';
    if (detail.includes('email')) {
      return res.status(409).json({
        message: 'An account or store with this email already exists.',
        errors: { email: 'Email is already registered.' },
      });
    }
    return res.status(409).json({ message: 'A duplicate record already exists.' });
  }

  if (err.code === '23503') {
    return res.status(400).json({ message: 'Referenced record does not exist.' });
  }

  if (err.code === '23514') {
    return res.status(400).json({ message: 'Input violates database validation constraints.' });
  }

  const status = err.status || 500;
  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[Server Error]', err);
  }

  return res.status(status).json({
    message: status >= 500 ? 'Internal server error.' : err.message,
    ...(err.errors ? { errors: err.errors } : {}),
  });
}

module.exports = {
  notFoundHandler,
  errorHandler,
};
