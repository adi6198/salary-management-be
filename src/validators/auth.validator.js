const { isRequired, isEmail } = require('./common.validator');

/**
 * Validate login request payload.
 * @param {object} data 
 * @returns {object|null}
 */
const validateLogin = (data) => {
  const errors = {};

  if (!isRequired(data.email)) {
    errors.email = 'Email is required';
  } else if (!isEmail(data.email)) {
    errors.email = 'Invalid email format';
  }

  if (!isRequired(data.password)) {
    errors.password = 'Password is required';
  }

  return Object.keys(errors).length > 0 ? errors : null;
};

module.exports = validateLogin;
