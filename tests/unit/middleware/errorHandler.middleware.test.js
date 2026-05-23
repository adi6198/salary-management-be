const errorHandler = require('../../../src/middleware/errorHandler.middleware');
const ValidationError = require('../../../src/errors/ValidationError');
const logger = require('../../../src/config/logger');

jest.mock('../../../src/config/logger');

describe('Error Handler Middleware', () => {
  let req;
  let res;
  let next;

  beforeEach(() => {
    req = {};
    res = {
      status: jest.fn().mockReturnThis(),
      json: jest.fn().mockReturnThis()
    };
    next = jest.fn();
    jest.clearAllMocks();
  });

  it('should handle custom AppErrors (e.g. ValidationError) and return its details', () => {
    const error = new ValidationError('Invalid request data', { field: 'Email format is wrong' });

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(400);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid request data',
        details: { field: 'Email format is wrong' }
      }
    });
  });

  it('should handle generic errors, log them, and return 500 status', () => {
    const error = new Error('Database crash!');

    errorHandler(error, req, res, next);

    expect(res.status).toHaveBeenCalledWith(500);
    expect(res.json).toHaveBeenCalledWith({
      success: false,
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Something went wrong!!'
      }
    });
  });
});
