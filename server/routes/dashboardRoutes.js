const express = require('express');
const router = express.Router();
const { dashboardController } = require('../controllers');
const { protect } = require('../middleware');

// Apply auth middleware to all routes
router.use(protect);

// @route   GET /api/dashboard
router.get('/', dashboardController.getDashboard);

// @route   GET /api/dashboard/leaderboard
router.get('/leaderboard', dashboardController.getLeaderboard);

// @route   GET /api/dashboard/kpi-analytics
router.get('/kpi-analytics', dashboardController.getKpiAnalytics);

module.exports = router;
