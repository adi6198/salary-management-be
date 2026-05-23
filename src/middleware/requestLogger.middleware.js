const logger = require('../config/logger');

/**
 * Express Middleware to log incoming requests.
 */
const requestLogger = (req, res, next) => {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const { method, originalUrl, ip } = req;
    const { statusCode } = res;
    
    const message = `${method} ${originalUrl} ${statusCode} - ${duration}ms`;
    
    if (statusCode >= 500) {
      console.error(message, { method, originalUrl, statusCode, duration, ip });
    } else if (statusCode >= 400) {
      console.warn(message, { method, originalUrl, statusCode, duration, ip });
    } else {
      console.info(message, { method, originalUrl, statusCode, duration, ip });
    }
  });
  
  next();
};

module.exports = requestLogger;
