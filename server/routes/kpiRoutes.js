const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { kpiController } = require('../controllers');
const { protect, validate } = require('../middleware');

// Apply auth middleware to all routes
router.use(protect);

// @route   GET /api/kpis/categories
router.get('/categories', kpiController.getCategories);

// @route   GET /api/kpis
router.get('/', kpiController.getKpis);

// @route   GET /api/kpis/:id
router.get('/:id', kpiController.getKpi);

// @route   POST /api/kpis
router.post('/', [
    body('name').notEmpty().withMessage('KPI name is required'),
    body('description').notEmpty().withMessage('Description is required'),
    body('category').isIn(['delivery', 'quality', 'efficiency', 'stability', 'impact'])
        .withMessage('Invalid category'),
    body('measurementType').isIn(['percentage', 'rating', 'numeric', 'boolean'])
        .withMessage('Invalid measurement type'),
    body('target.value').isNumeric().withMessage('Target value is required')
], validate, kpiController.createKpi);

// @route   PUT /api/kpis/:id
router.put('/:id', kpiController.updateKpi);

// @route   DELETE /api/kpis/:id
router.delete('/:id', kpiController.deleteKpi);

// @route   PATCH /api/kpis/:id/toggle
router.patch('/:id/toggle', kpiController.toggleKpiStatus);

// @route   POST /api/kpis/:id/assign
router.post('/:id/assign', [
    body('employeeIds').isArray().withMessage('Employee IDs must be an array')
], validate, kpiController.bulkAssignKpi);

module.exports = router;
