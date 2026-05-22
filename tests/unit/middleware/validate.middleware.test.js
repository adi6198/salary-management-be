const validateMiddleware = require('../../../src/middleware/validate.middleware');
const ValidationError = require('../../../src/errors/ValidationError');

describe('Validate Middleware', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = { body: {} };
    res = {};
    next = jest.fn();
  });

  it('should call next() if validation passes', () => {
    const mockValidator = jest.fn().mockReturnValue(null);
    const middleware = validateMiddleware(mockValidator);

    middleware(req, res, next);

    expect(mockValidator).toHaveBeenCalledWith(req.body);
    expect(next).toHaveBeenCalledWith();
  });

  it('should call next(ValidationError) if validation fails', () => {
    const mockErrors = { field: 'Field is invalid' };
    const mockValidator = jest.fn().mockReturnValue(mockErrors);
    const middleware = validateMiddleware(mockValidator);

    middleware(req, res, next);

    expect(mockValidator).toHaveBeenCalledWith(req.body);
    expect(next).toHaveBeenCalledWith(expect.any(ValidationError));
    expect(next.mock.calls[0][0].details).toEqual(mockErrors);
  });
});
