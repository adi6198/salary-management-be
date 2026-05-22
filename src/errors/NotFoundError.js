const AppError = require('./AppError');

class NotFoundError extends AppError {
  constructor(message, details = null) {
    super(message || 'Not Found', 404, 'NOT_FOUND', details);
  }
}

module.exports = NotFoundError;
