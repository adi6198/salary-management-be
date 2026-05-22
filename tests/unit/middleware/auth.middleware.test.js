const authMiddleware = require('../../../src/middleware/auth.middleware');
const { verifyToken } = require('../../../src/utils/jwt');
const { User } = require('../../mocks/sequelizeMock');
const AuthenticationError = require('../../../src/errors/AuthenticationError');

jest.mock('../../../src/utils/jwt');
jest.mock('../../../src/models', () => ({
  User: require('../../mocks/sequelizeMock').User
}));

describe('Auth Middleware', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = {
      headers: {}
    };
    res = {};
    next = jest.fn();
    jest.clearAllMocks();
  });

  it('should call next with AuthenticationError if Authorization header is missing', async () => {
    await authMiddleware(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(AuthenticationError));
    expect(next.mock.calls[0][0].message).toBe('Authorization header is missing');
  });

  it('should call next with AuthenticationError if Authorization header does not start with Bearer', async () => {
    req.headers.authorization = 'Basic token';
    await authMiddleware(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(AuthenticationError));
    expect(next.mock.calls[0][0].message).toBe('Invalid authorization scheme, must be Bearer');
  });

  it('should call next with AuthenticationError if token verification fails', async () => {
    req.headers.authorization = 'Bearer invalidtoken';
    verifyToken.mockImplementation(() => {
      throw new Error('jwt expired');
    });

    await authMiddleware(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(AuthenticationError));
    expect(next.mock.calls[0][0].message).toBe('Invalid or expired token');
  });

  it('should call next with AuthenticationError if user is not found in database', async () => {
    req.headers.authorization = 'Bearer validtoken';
    verifyToken.mockReturnValue({ userId: '123' });
    jest.spyOn(User, 'findByPk').mockResolvedValue(null);

    await authMiddleware(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(AuthenticationError));
    expect(next.mock.calls[0][0].message).toBe('User not found');
  });

  it('should call next with AuthenticationError if user is inactive', async () => {
    req.headers.authorization = 'Bearer validtoken';
    verifyToken.mockReturnValue({ userId: '123' });
    jest.spyOn(User, 'findByPk').mockResolvedValue({ id: '123', is_active: false });

    await authMiddleware(req, res, next);
    expect(next).toHaveBeenCalledWith(expect.any(AuthenticationError));
    expect(next.mock.calls[0][0].message).toBe('User account is deactivated');
  });

  it('should attach user to req.user and call next() on success', async () => {
    req.headers.authorization = 'Bearer validtoken';
    verifyToken.mockReturnValue({ userId: '123' });
    const mockUser = { id: '123', email: 'admin@company.com', is_active: true };
    jest.spyOn(User, 'findByPk').mockResolvedValue(mockUser);

    await authMiddleware(req, res, next);

    expect(req.user).toBe(mockUser);
    expect(next).toHaveBeenCalledWith();
  });
});
