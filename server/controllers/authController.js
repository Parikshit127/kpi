const { Admin, Employee } = require('../models');
const { generateToken, asyncHandler } = require('../middleware');

// @desc    Register a new Team Lead (Admin)
// @route   POST /api/auth/register
// @access  Public
const register = asyncHandler(async (req, res) => {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Please provide name, email and password'
        });
    }

    // Check if user exists in Admin
    const adminExists = await Admin.findOne({ email });

    if (adminExists) {
        return res.status(400).json({
            success: false,
            message: 'Email already exists'
        });
    }

    // Create Admin (Team Lead)
    const admin = await Admin.create({
        name,
        email,
        password,
        isActive: true, // Default to active
        lastLogin: new Date()
    });

    const token = generateToken(admin._id);

    res.status(201).json({
        success: true,
        message: 'Registration successful',
        data: {
            token,
            user: {
                id: admin._id,
                email: admin.email,
                name: admin.name,
                role: 'Admin', // Frontend sees this as Admin/Team Lead
                roleType: 'admin'
            }
        }
    });
});

// @desc    Login user (Admin or Employee)
// @route   POST /api/auth/login
// @access  Public
const login = asyncHandler(async (req, res) => {
    const { email, password } = req.body;

    // Validate input
    if (!email || !password) {
        return res.status(400).json({
            success: false,
            message: 'Please provide email and password'
        });
    }

    // Check Admin first
    let user = await Admin.findOne({ email }).select('+password');
    let roleType = 'admin';

    if (!user) {
        // Check Employee
        user = await Employee.findOne({ email }).select('+password');
        roleType = 'employee';
    }

    if (!user) {
        return res.status(401).json({
            success: false,
            message: 'Invalid credentials'
        });
    }

    // Check if active
    if ((roleType === 'admin' && !user.isActive) || (roleType === 'employee' && user.status !== 'active')) {
        return res.status(401).json({
            success: false,
            message: 'Account is deactivated'
        });
    }

    // Check password
    const isMatch = await user.comparePassword(password);

    if (!isMatch) {
        return res.status(401).json({
            success: false,
            message: 'Invalid credentials'
        });
    }

    // Update last login (only for Admin currently supported by schema, try for Employee if method exists)
    if (roleType === 'admin' && user.updateLastLogin) {
        await user.updateLastLogin();
    }
    // Employee schema doesn't have updateLastLogin usually, unless we added it. We didn't. 
    // If we want to track last login for employee, we should add it to schema, but keeping it simple for now.

    // Generate token
    const token = generateToken(user._id);

    res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
            token,
            user: {
                id: user._id,
                email: user.email,
                name: user.name,
                role: roleType === 'admin' ? 'Admin' : user.role,
                roleType,
                lastLogin: user.lastLogin || null
            }
        }
    });
});

// @desc    Get current user profile
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
    // req.user is set by protect middleware
    const user = req.user;

    res.status(200).json({
        success: true,
        data: {
            id: user._id,
            email: user.email,
            name: user.name,
            role: user.role || 'Admin',
            roleType: user.roleType,
            lastLogin: user.lastLogin,
            createdAt: user.createdAt
        }
    });
});

// @desc    Update password
// @route   PUT /api/auth/password
// @access  Private
const updatePassword = asyncHandler(async (req, res) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        return res.status(400).json({
            success: false,
            message: 'Please provide current and new password'
        });
    }

    if (newPassword.length < 8) {
        return res.status(400).json({
            success: false,
            message: 'New password must be at least 8 characters'
        });
    }

    // Get user with password
    const Model = req.user.roleType === 'admin' ? Admin : Employee;
    const user = await Model.findById(req.user._id).select('+password');

    // Check current password
    const isMatch = await user.comparePassword(currentPassword);

    if (!isMatch) {
        return res.status(401).json({
            success: false,
            message: 'Current password is incorrect'
        });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    // Generate new token
    const token = generateToken(user._id);

    res.status(200).json({
        success: true,
        message: 'Password updated successfully',
        data: { token }
    });
});

// @desc    Update profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
    const { name, email } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;

    const Model = req.user.roleType === 'admin' ? Admin : Employee;

    const user = await Model.findByIdAndUpdate(
        req.user._id,
        updateData,
        { new: true, runValidators: true }
    );

    res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: {
            id: user._id,
            email: user.email,
            name: user.name,
            roleType: req.user.roleType
        }
    });
});

// @desc    Verify token validity
// @route   GET /api/auth/verify
// @access  Private
const verifyToken = asyncHandler(async (req, res) => {
    res.status(200).json({
        success: true,
        message: 'Token is valid',
        data: {
            user: {
                id: req.user._id,
                email: req.user.email,
                name: req.user.name,
                roleType: req.user.roleType
            }
        }
    });
});

module.exports = {
    register,
    login,
    getMe,
    updatePassword,
    updateProfile,
    verifyToken
};
