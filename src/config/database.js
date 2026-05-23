const env = require('./env');

const dbConfig = {
  username: env.DB.USER,
  password: env.DB.PASSWORD,
  database: env.DB.NAME,
  host: env.DB.HOST,
  port: env.DB.PORT,
  dialect: 'postgres',
  logging: env.NODE_ENV === 'development' ? (msg) => {
    // Extract only the SQL query to keep log clean
    const match = msg.match(/Executing \([^)]+\): (.*)/);
    const sql = match ? match[1] : msg;
    // Log via dev system logger
    console.log(`[SQL] ${sql}`);
  } : false,
  define: {
    underscored: true,
    timestamps: true,
    createdAt: 'created_at',
    updatedAt: 'updated_at'
  }
};

module.exports = {
  development: dbConfig,
  test: {
    ...dbConfig,
    database: env.DB.NAME,
    logging: false
  },
  production: {
    ...dbConfig,
    logging: false,
    dialectOptions: {
      ssl: {
        require: true,
        // Use rejectUnauthorized: false if you don't have the CA certificate file 
        // (Commonly needed for local development or certain cloud providers)
        rejectUnauthorized: false 
      }
    }
  }
};
