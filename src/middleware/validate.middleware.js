const ValidationError = require('../errors/ValidationError');

/**
 * Middleware factory to validate request body using custom validator functions.
 * @param {Function} validatorFunction 
 */
const validateMiddleware = (validatorFunction) => {
  return (req, res, next) => {
    const errors = validatorFunction(req.body);
    if (errors) {
      return next(new ValidationError('Validation failed', errors));
    }
    next();
  };
};

module.exports = validateMiddleware;
