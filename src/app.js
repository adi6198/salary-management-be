const express = require('express');
const cors = require('cors');
const requestLogger = require('./middleware/requestLogger.middleware');
const errorHandler = require('./middleware/errorHandler.middleware');
const routes = require('./routes');
const NotFoundError = require('./errors/NotFoundError');
const runMigrations = require('../src/utils/runMigrations');

const app = express();

// Parse JSON request bodies
app.use(express.json());

// Enable CORS
app.use(cors());

// Log requests
app.use(requestLogger);

app.use('/health-check', (req, res) => {
  return res.send('Salary management BE server running');
});

// Mount API routes under /api/v1
app.use('/api/v1', routes);

// Catch 404 and forward to error handler
app.use((req, res, next) => {
  next(new NotFoundError(`Route not found: ${req.method} ${req.path}`));
});

// Centralized error handling
app.use(errorHandler);

module.exports = app;
