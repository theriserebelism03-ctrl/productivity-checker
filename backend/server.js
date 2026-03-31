/**
 * Productivity Tracker Backend Server
 * Express API with MongoDB integration
 */

require('express-async-errors');
require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const bodyParser = require('body-parser');

// Import routes and middleware
const trackingRoutes = require('./routes/api');
const errorHandler = require('./middleware/errorHandler');
const connectDB = require('./config/database');

// Initialize Express app
const app = express();

// Middleware
app.use(cors());
app.use(bodyParser.json({ limit: '10mb' }));
app.use(bodyParser.urlencoded({ limit: '10mb', extended: true }));

// Connect to MongoDB
connectDB();

// API Routes
app.use('/api', trackingRoutes);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Productivity Tracker API is running',
    timestamp: new Date().toISOString()
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.json({
    name: 'Productivity Tracker API',
    version: '1.0.0',
    description: 'Backend API for Productivity Tracker Chrome Extension',
    endpoints: {
      health: 'GET /health',
      track: 'POST /api/track',
      report: 'GET /api/report',
      stats: 'GET /api/stats',
      delete: 'DELETE /api/data/:date'
    }
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested endpoint does not exist.',
    path: req.path
  });
});

// Error handling middleware
app.use(errorHandler);

// Start server
const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  console.log(`
╔════════════════════════════════════════════════════════╗
║     Productivity Tracker API - Server Started          ║
╠════════════════════════════════════════════════════════╣
║  Port: ${PORT}                                           ║
║  Environment: ${process.env.NODE_ENV || 'development'}                     ║
║  Database: MongoDB (${process.env.MONGODB_URI || 'mongodb://localhost:27017/productivity-tracker'})
║                                                        ║
║  API Health: http://localhost:${PORT}/health             ║
║  API Root: http://localhost:${PORT}/                     ║
╚════════════════════════════════════════════════════════╝
  `);
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    mongoose.connection.close();
    process.exit(0);
  });
});

module.exports = app;
