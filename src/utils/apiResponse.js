const sendSuccess = (res, data, pagination = null, statusCode = 200) => {
  const response = {
    success: true,
    data
  };

  if (pagination) {
    response.pagination = pagination;
  }

  return res.status(statusCode).json(response);
};

const sendError = (res, error, statusCode = 500) => {
  const response = {
    success: false,
    error: {
      code: error.errorCode || 'INTERNAL_SERVER_ERROR',
      message: error.message || 'Something went wrong!!!'
    }
  };

  if (error.details) {
    response.error.details = error.details;
  }

  return res.status(statusCode).json(response);
};

module.exports = {
  sendSuccess,
  sendError
};
