const authService = require('../services/auth.service');
const { sendSuccess } = require('../utils/apiResponse');

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const data = await authService.login(email, password);
    return sendSuccess(res, data, null, 200);
  } catch (error) {
    console.error('Error in login by email and password', error);
    next(error);
  }
};

const me = async (req, res, next) => {
  try {
    const user = req.user;
    const profile = {
      id: user.id,
      email: user.email,
      firstName: user.first_name,
      lastName: user.last_name,
      role: user.role
    };
    return sendSuccess(res, profile, null, 200);
  } catch (error) {
    console.error('Error in getting user details by token', error);
    next(error);
  }
};

module.exports = {
  login,
  me
};
