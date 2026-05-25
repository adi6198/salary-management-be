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
const allowedOrigins = [
  'https://salary-management-fe.vercel.app',
  'http://localhost:5173',
  'http://localhost:3000'
];
app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || origin.startsWith('https://salary-management-fe.vercel.app')) {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  }
}));

// Log requests
app.use(requestLogger);

app.get('/health-check', (req, res) => {
  return res.send('Salary management BE server running');
});

// Mount API routes under /api/v1
app.use('/api/v1', routes);

// Endpoint to trigger seeding
app.post('/api/v1/seed-employees', (req, res) => {
  const { exec } = require('child_process');
  // Run asynchronously and return immediately to avoid timeout
  exec('node scripts/seed-employees.js', (error, stdout, stderr) => {
    if (error) {
      console.error(`Seeding error: ${error.message}`);
      return;
    }
    console.log(`Seeding output: ${stdout}`);
  });
  res.status(202).json({ message: 'Seeding process started in the background.' });
});

// Catch 404 and forward to error handler
app.use((req, res, next) => {
  next(new NotFoundError(`Route not found: ${req.method} ${req.path}`));
});

// Centralized error handling
app.use(errorHandler);

module.exports = app;
