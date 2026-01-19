const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { employeeController } = require('../controllers');
const { protect, validate } = require('../middleware');

// Apply auth middleware to all routes
router.use(protect);

// @route   GET /api/employees
router.get('/', employeeController.getEmployees);

// @route   GET /api/employees/:id
router.get('/:id', employeeController.getEmployee);

// @route   GET /api/employees/:id/performance
router.get('/:id/performance', employeeController.getEmployeePerformance);

// @route   POST /api/employees
router.post('/', [
    body('name').notEmpty().withMessage('Name is required'),
    body('role').notEmpty().withMessage('Role is required')
], validate, employeeController.createEmployee);

// @route   PUT /api/employees/:id
router.put('/:id', employeeController.updateEmployee);

// @route   DELETE /api/employees/:id
router.delete('/:id', employeeController.deleteEmployee);

// @route   PATCH /api/employees/:id/status
router.patch('/:id/status', [
    body('status').isIn(['active', 'inactive', 'probation', 'terminated'])
        .withMessage('Invalid status')
], validate, employeeController.updateEmployeeStatus);

// @route   PUT /api/employees/:id/kpis
router.put('/:id/kpis', [
    body('kpiIds').isArray().withMessage('KPI IDs must be an array')
], validate, employeeController.assignKpis);

module.exports = router;
