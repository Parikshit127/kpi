const express = require('express');
const router = express.Router();
const { body } = require('express-validator');
const { authController } = require('../controllers');
const { protect, validate } = require('../middleware');

// @route   POST /api/auth/register
router.post('/register', [
    body('name').notEmpty().withMessage('Name is required'),
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters')
], validate, authController.register);

// @route   POST /api/auth/login
router.post('/login', [
    body('email').isEmail().withMessage('Please provide a valid email'),
    body('password').notEmpty().withMessage('Password is required')
], validate, authController.login);

// @route   GET /api/auth/me
router.get('/me', protect, authController.getMe);

// @route   GET /api/auth/verify
router.get('/verify', protect, authController.verifyToken);

// @route   PUT /api/auth/password
router.put('/password', protect, [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword').isLength({ min: 8 }).withMessage('New password must be at least 8 characters')
], validate, authController.updatePassword);

// @route   PUT /api/auth/profile
router.put('/profile', protect, authController.updateProfile);

module.exports = router;
