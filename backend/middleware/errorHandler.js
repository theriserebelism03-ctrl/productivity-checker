/**
 * Error Handler Middleware
 * Centralized error handling for all routes
 */

function errorHandler(err, req, res, next) {
  console.error('Error:', err);

  // Default error properties
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let error = err.error || 'Server Error';

  // Mongoose validation error
  if (err.name === 'ValidationError') {
    status = 400;
    error = 'Validation Error';
    message = Object.values(err.errors).map(e => e.message).join(', ');
  }

  // Mongoose cast error
  if (err.name === 'CastError') {
    status = 400;
    error = 'Invalid ID';
    message = `Invalid ${err.path}: ${err.value}`;
  }

  // Mongoose duplicate key error
  if (err.code === 11000) {
    status = 409;
    error = 'Duplicate Entry';
    message = `${Object.keys(err.keyValue)[0]} already exists`;
  }

  // JWT errors
  if (err.name === 'JsonWebTokenError') {
    status = 401;
    error = 'Authentication Error';
    message = 'Invalid token';
  }

  if (err.name === 'TokenExpiredError') {
    status = 401;
    error = 'Token Expired';
    message = 'Your session has expired';
  }

  res.status(status).json({
    error,
    message,
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
}

module.exports = errorHandler;
