const authService = require('../../../src/services/auth.service');
const { User } = require('../../mocks/sequelizeMock');

jest.mock('../../../src/models', () => ({
  User: require('../../mocks/sequelizeMock').User
}));

const { hashPassword } = require('../../../src/utils/password');

describe('Auth Service', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should authenticate user with correct credentials and return token & user profile', async () => {
    const rawPassword = 'password123';
    const hashedPassword = await hashPassword(rawPassword);
    
    const mockUserInstance = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'admin@company.com',
      password_hash: hashedPassword,
      first_name: 'Admin',
      last_name: 'User',
      role: 'HR_MANAGER',
      is_active: true
    };

    jest.spyOn(User, 'findOne').mockResolvedValue(mockUserInstance);

    const result = await authService.login('admin@company.com', rawPassword);

    expect(result).toBeDefined();
    expect(result.token).toBeDefined();
    expect(result.user).toBeDefined();
    expect(result.user.id).toBe(mockUserInstance.id);
    expect(result.user.email).toBe(mockUserInstance.email);
    expect(result.user.firstName).toBe(mockUserInstance.first_name);
    expect(result.user.lastName).toBe(mockUserInstance.last_name);
    expect(result.user.role).toBe(mockUserInstance.role);
  });

  it('should throw AuthenticationError when user is not found', async () => {
    jest.spyOn(User, 'findOne').mockResolvedValue(null);

    await expect(authService.login('notfound@company.com', 'password'))
      .rejects
      .toThrow('Invalid email or password');
  });

  it('should throw AuthenticationError when user is inactive', async () => {
    const mockUserInstance = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'admin@company.com',
      password_hash: 'somehash',
      first_name: 'Admin',
      last_name: 'User',
      role: 'HR_MANAGER',
      is_active: false
    };

    jest.spyOn(User, 'findOne').mockResolvedValue(mockUserInstance);

    await expect(authService.login('admin@company.com', 'password'))
      .rejects
      .toThrow('User account is deactivated');
  });

  it('should throw AuthenticationError when password is incorrect', async () => {
    const hashedPassword = await hashPassword('password123');
    const mockUserInstance = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      email: 'admin@company.com',
      password_hash: hashedPassword,
      first_name: 'Admin',
      last_name: 'User',
      role: 'HR_MANAGER',
      is_active: true
    };

    jest.spyOn(User, 'findOne').mockResolvedValue(mockUserInstance);

    await expect(authService.login('admin@company.com', 'wrongpassword'))
      .rejects
      .toThrow('Invalid email or password');
  });
});
