const { User } = require('../models');
const { comparePassword } = require('../utils/password');
const { generateToken } = require('../utils/jwt');
const AuthenticationError = require('../errors/AuthenticationError');

/**
 * Log in a user.
 * @param {string} email 
 * @param {string} password 
 * @returns {Promise<{token: string, user: object}>}
 */
const login = async (email, password) => {
  const user = await User.findOne({
    where: { email }
  });

  if (!user) {
    throw new AuthenticationError('Invalid email or password');
  }

  if (!user.is_active) {
    throw new AuthenticationError('User account is deactivated');
  }

  const isPasswordValid = await comparePassword(password, user.password_hash);
  if (!isPasswordValid) {
    throw new AuthenticationError('Invalid email or password');
  }

  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role
  };

  const token = generateToken(payload);

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role
    }
  };
};

module.exports = {
  login
};
