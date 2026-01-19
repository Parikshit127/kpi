const express = require('express');
const router = express.Router();
const { reportController } = require('../controllers');
const { protect } = require('../middleware');

// Apply auth middleware to all routes
router.use(protect);

// @route   GET /api/reports/daily
router.get('/daily', reportController.getDailySummary);

// @route   GET /api/reports/weekly
router.get('/weekly', reportController.getWeeklyReport);

// @route   GET /api/reports/monthly
router.get('/monthly', reportController.getMonthlyReport);

// @route   GET /api/reports/export/csv
router.get('/export/csv', reportController.exportCsv);

// @route   GET /api/reports/export/pdf
router.get('/export/pdf', reportController.exportPdf);

module.exports = router;
