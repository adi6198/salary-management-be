const AppError = require('./AppError');

class ConflictError extends AppError {
  constructor(message, details = null) {
    super(message || 'Conflict Error', 409, 'CONFLICT', details);
  }
}

module.exports = ConflictError;
