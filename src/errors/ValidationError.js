const AppError = require('./AppError');

class ValidationError extends AppError {
  constructor(message, details = null) {
    super(message || 'Validation Error', 400, 'VALIDATION_ERROR', details);
  }
}

module.exports = ValidationError;
