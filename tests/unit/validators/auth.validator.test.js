const validateLogin = require('../../../src/validators/auth.validator');

describe('Auth Validator', () => {
  it('should pass with valid credentials', () => {
    const data = { email: 'admin@company.com', password: 'password123' };
    const errors = validateLogin(data);
    expect(errors).toBeNull();
  });

  it('should return errors for missing email or password', () => {
    const data = {};
    const errors = validateLogin(data);
    expect(errors).not.toBeNull();
    expect(errors.email).toBeDefined();
    expect(errors.password).toBeDefined();
  });

  it('should return errors for invalid email format', () => {
    const data = { email: 'invalidemail', password: 'password123' };
    const errors = validateLogin(data);
    expect(errors).not.toBeNull();
    expect(errors.email).toBeDefined();
    expect(errors.password).toBeUndefined();
  });
});
