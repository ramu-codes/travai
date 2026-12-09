/**
 * File: middleware/errorMiddleware.js
 * Purpose: Produces consistent 404 and JSON error responses.
 * Used by: server.js after all API routes.
 * Security: Internal stack traces and database details stay out of production responses.
 */
const AppError = require('../utils/AppError');

function notFound(req, res, next) {
  next(new AppError(404, `Route not found: ${req.method} ${req.originalUrl}`));
}

function errorHandler(error, req, res, next) {
  if (res.headersSent) return next(error);

  let statusCode = error.statusCode || 500;
  let message = error.isOperational ? error.message : 'An unexpected server error occurred.';

  if (['ValidationError', 'CastError'].includes(error.name)) {
    statusCode = 400;
    message = 'The submitted data is invalid.';
  }
  if (error.code === 11000) {
    statusCode = 409;
    message = 'A record with that value already exists.';
  }
  if (error.name === 'MulterError') {
    statusCode = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    message = error.code === 'LIMIT_FILE_SIZE' ? 'The file exceeds the upload limit.' : 'Invalid file upload.';
  }

  if (statusCode >= 500) console.error(error);
  res.status(statusCode).json({ message, details: error.details || undefined });
}

module.exports = { notFound, errorHandler };
