const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config();

const env = {
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT, 10) || 3000,
  
  DB: {
    HOST: process.env.DB_HOST || 'localhost',
    PORT: parseInt(process.env.DB_PORT, 10) || 5432,
    USER: process.env.DB_USER || 'postgres',
    PASSWORD: process.env.DB_PASSWORD || 'postgres',
    NAME: process.env.NODE_ENV === 'test' 
      ? (process.env.DB_NAME_TEST || 'salary_management_test')
      : (process.env.DB_NAME || 'salary_management')
  },
  
  JWT: {
    SECRET: process.env.JWT_SECRET || 'super_secret_jwt_key_change_me_in_production',
    EXPIRES_IN: process.env.JWT_EXPIRES_IN || '24h'
  },
  
  LOG_LEVEL: process.env.LOG_LEVEL || 'info'
};

// Validate critical configurations in production
if (env.NODE_ENV === 'production' && env.JWT.SECRET === 'super_secret_jwt_key_change_me_in_production') {
  console.warn('WARNING: Running in production with default JWT_SECRET! Please change it.');
}

module.exports = env;
