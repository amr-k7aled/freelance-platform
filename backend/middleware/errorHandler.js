'use strict';

// FIX #10: Proper error handler — handles SSE responses (already ended),
// duplicate entry MySQL errors, and validation errors distinctly
const errorHandler = (err, req, res, next) => {
  // Don't try to send if SSE already streamed/ended
  if (res.writableEnded || res.headersSent) {
    console.error('❌ Error after response sent:', err.message);
    return;
  }

  // MySQL duplicate entry
  if (err.code === 'ER_DUP_ENTRY') {
    return res.status(409).json({ error: 'Duplicate entry — record already exists' });
  }
  // MySQL FK constraint
  if (err.code === 'ER_NO_REFERENCED_ROW_2') {
    return res.status(400).json({ error: 'Referenced record does not exist' });
  }
  // JWT errors
  if (err.name === 'JsonWebTokenError' || err.name === 'TokenExpiredError') {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }

  const status = err.status || err.statusCode || 500;
  console.error(`❌ [${status}] ${req.method} ${req.path} —`, err.message);

  res.status(status).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
};

module.exports = errorHandler;
