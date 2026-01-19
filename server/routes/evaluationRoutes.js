const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { evaluationController } = require('../controllers');
const { protect, validate } = require('../middleware');

// Apply auth middleware to all routes
router.use(protect);

// @route   GET /api/evaluations
router.get('/', evaluationController.getEvaluations);

// @route   GET /api/evaluations/employee/:employeeId/kpis
router.get('/employee/:employeeId/kpis', evaluationController.getEmployeeKpisForRating);

// @route   GET /api/evaluations/aggregate/:employeeId
router.get('/aggregate/:employeeId', evaluationController.getAggregatedEvaluations);

// @route   GET /api/evaluations/:id
router.get('/:id', evaluationController.getEvaluation);

// @route   POST /api/evaluations
router.post('/', [
    body('employeeId').notEmpty().withMessage('Employee ID is required'),
    body('evaluationDate').notEmpty().withMessage('Evaluation date is required'),
    body('kpiRatings').isArray({ min: 1 }).withMessage('At least one KPI rating is required'),
    body('kpiRatings.*.kpiId').notEmpty().withMessage('KPI ID is required'),
    body('kpiRatings.*.actualValue').isNumeric().withMessage('Actual value must be numeric')
], validate, evaluationController.createEvaluation);

// @route   PUT /api/evaluations/:id
router.put('/:id', evaluationController.updateEvaluation);

// @route   DELETE /api/evaluations/:id
router.delete('/:id', evaluationController.deleteEvaluation);

module.exports = router;
