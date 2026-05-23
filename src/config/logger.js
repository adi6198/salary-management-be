const winston = require('winston');
const env = require('./env');
const util = require('util');

const levels = {
  error: 0,
  warn: 1,
  info: 2,
  http: 3,
  debug: 4,
};

const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'green',
  http: 'magenta',
  debug: 'white',
};

winston.addColors(colors);

const format = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss:ms' }),
  env.NODE_ENV === 'development'
    ? winston.format.combine(
        winston.format.colorize({ all: true }),
        winston.format.printf(
          (info) => {
            const { timestamp, level, message, ...meta } = info;
            const metaStr = Object.keys(meta).length ? ` ${JSON.stringify(meta)}` : '';
            return `[${timestamp}] ${level}: ${message}${metaStr}`;
          }
        )
      )
    : winston.format.json()
);

const transports = [
  new winston.transports.Console()
];

const logger = winston.createLogger({
  level: env.NODE_ENV === 'test' ? 'error' : (env.LOG_LEVEL || 'info'),
  levels,
  format,
  transports,
});

// Helper function to mirror native console formatting
const formatMessage = (args) => {
  // util.format automatically handles %s, objects, arrays, and error stacks
  return util.format(...args);
};

// 2. Override Console Functions
console.log = (...args) => logger.info(formatMessage(args));
console.info = (...args) => logger.info(formatMessage(args));
console.warn = (...args) => logger.warn(formatMessage(args));
console.error = (...args) => logger.error(formatMessage(args));
console.debug = (...args) => logger.debug(formatMessage(args));

module.exports = logger;
