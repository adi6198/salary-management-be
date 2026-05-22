const AppError = require('./AppError');

class AuthenticationError extends AppError {
  constructor(message, details = null) {
    super(message || 'Authentication Error', 401, 'AUTHENTICATION_ERROR', details);
  }
}

module.exports = AuthenticationError;
