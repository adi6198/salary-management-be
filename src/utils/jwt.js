const jwt = require('jsonwebtoken');
const env = require('../config/env');

/**
 * Generate a JWT token.
 * @param {object} payload 
 * @returns {string}
 */
const generateToken = (payload) => {
  return jwt.sign(payload, env.JWT.SECRET, {
    expiresIn: env.JWT.EXPIRES_IN
  });
};

/**
 * Verify a JWT token.
 * @param {string} token 
 * @returns {object}
 */
const verifyToken = (token) => {
  return jwt.verify(token, env.JWT.SECRET);
};

module.exports = {
  generateToken,
  verifyToken
};
