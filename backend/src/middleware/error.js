const { ZodError } = require('zod');
const { AppError } = require('../utils/errors');

function notFound(req, res) {
  res.status(404).json({ success: false, error: { code: 'NOT_FOUND', message: `Route ${req.method} ${req.originalUrl} not found` } });
}

function errorHandler(error, req, res, next) {
  if (error instanceof ZodError) {
    return res.status(400).json({
      success: false,
      error: { code: 'VALIDATION_ERROR', message: 'Invalid request data', details: error.flatten() }
    });
  }
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({
      success: false,
      error: { code: error.code, message: error.message, details: error.details }
    });
  }
  if (error.code === '23505') {
    return res.status(409).json({ success: false, error: { code: 'CONFLICT', message: 'The submitted value already exists' } });
  }
  if (error.code === '23503') {
    return res.status(400).json({ success: false, error: { code: 'INVALID_REFERENCE', message: 'A related record does not exist' } });
  }
  console.error(error);
  res.status(500).json({ success: false, error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } });
}

module.exports = { notFound, errorHandler };

