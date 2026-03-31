/**
 * API Routes
 * RESTful endpoints for tracking and reporting
 */

const express = require('express');
const router = express.Router();
const {
  trackUsage,
  getReport,
  getStats,
  deleteData,
  getHealth
} = require('../controllers/trackingController');

/**
 * Tracking Endpoints
 */

// POST /api/track - Store usage data
router.post('/track', trackUsage);

// GET /api/report - Get productivity report for a specific date
// Query params: ?date=YYYY-MM-DD (defaults to today)
router.get('/report', getReport);

// GET /api/stats - Get weekly statistics
router.get('/stats', getStats);

// DELETE /api/data/:date - Delete data for a specific date
router.delete('/data/:date', deleteData);

// GET /api/health - Health check
router.get('/health', getHealth);

/**
 * Error handling for undefined routes within /api
 */
router.use((req, res) => {
  res.status(404).json({
    error: 'Not Found',
    message: 'The requested API endpoint does not exist',
    path: req.path,
    method: req.method
  });
});

module.exports = router;
