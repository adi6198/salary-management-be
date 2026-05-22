const AppError = require('../errors/AppError');
const { sendError } = require('../utils/apiResponse');
const logger = require('../config/logger');

/**
 * Express Error Handling Middleware.
 */
const errorHandler = (err, req, res, next) => {
  if (err instanceof AppError) {
    return sendError(res, err, err.statusCode);
  }

  // Handle standard JSON parsing errors in Express
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, {
      errorCode: 'BAD_REQUEST',
      message: 'Invalid JSON payload'
    }, 400);
  }

  // Log unhandled exceptions
  console.error(`Unhandled error: ${err.message}`, {
    stack: err.stack,
    path: req.path,
    method: req.method
  });

  // Return generic error message to protect internals
  return sendError(res, {
    errorCode: 'INTERNAL_SERVER_ERROR',
    message: 'Something went wrong!!'
  }, 500);
};

module.exports = errorHandler;
