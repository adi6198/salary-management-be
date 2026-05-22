const app = require('./app');
const env = require('./config/env');
require('./config/logger');
const { sequelize } = require('./models');
const runMigrations = require('./utils/runMigrations');

const startServer = async () => {
  try {
    // Authenticate database connection
    await sequelize.authenticate();
    console.info('Database connection established successfully.');

    console.info('---Running migrations---');
    await runMigrations();
    console.info('---Migrations complete---');

    // Start Express server
    const server = app.listen(env.PORT, () => {
      console.info(`Server is running in ${env.NODE_ENV} mode on port ${env.PORT}`);
    });

    // Handle graceful shutdown
    const shutdown = async () => {
      console.info('Received shutdown signal. Stopping server gracefully...');
      server.close(async () => {
        console.info('HTTP server closed.');
        try {
          await sequelize.close();
          console.info('Database connection closed.');
          process.exit(0);
        } catch (dbErr) {
          console.error('Error closing database connection:', dbErr);
          process.exit(1);
        }
      });
      
      // Force exit after 10 seconds
      setTimeout(() => {
        console.error('Could not close connections in time, forcefully shutting down');
        process.exit(1);
      }, 10000);
    };

    process.on('SIGTERM', shutdown);
    process.on('SIGINT', shutdown);

  } catch (error) {
    console.error('Unable to start the server:', error);
    process.exit(1);
  }
};

startServer();
