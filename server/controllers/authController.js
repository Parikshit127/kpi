const { Admin } = require('../models');
const { generateToken, asyncHandler } = require('../middleware');

// @desc    Login admin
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

    // Find admin by email (include password for comparison)
    const admin = await Admin.findOne({ email }).select('+password');

    if (!admin) {
        return res.status(401).json({
            success: false,
            message: 'Invalid credentials'
        });
    }

    // Check if admin is active
    if (!admin.isActive) {
        return res.status(401).json({
            success: false,
            message: 'Account is deactivated'
        });
    }

    // Check password
    const isMatch = await admin.comparePassword(password);

    if (!isMatch) {
        return res.status(401).json({
            success: false,
            message: 'Invalid credentials'
        });
    }

    // Update last login
    await admin.updateLastLogin();

    // Generate token
    const token = generateToken(admin._id);

    res.status(200).json({
        success: true,
        message: 'Login successful',
        data: {
            token,
            admin: {
                id: admin._id,
                email: admin.email,
                name: admin.name,
                lastLogin: admin.lastLogin
            }
        }
    });
});

// @desc    Get current admin profile
// @route   GET /api/auth/me
// @access  Private
const getMe = asyncHandler(async (req, res) => {
    const admin = await Admin.findById(req.admin._id);

    res.status(200).json({
        success: true,
        data: {
            id: admin._id,
            email: admin.email,
            name: admin.name,
            lastLogin: admin.lastLogin,
            createdAt: admin.createdAt
        }
    });
});

// @desc    Update admin password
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

    // Get admin with password
    const admin = await Admin.findById(req.admin._id).select('+password');

    // Check current password
    const isMatch = await admin.comparePassword(currentPassword);

    if (!isMatch) {
        return res.status(401).json({
            success: false,
            message: 'Current password is incorrect'
        });
    }

    // Update password
    admin.password = newPassword;
    await admin.save();

    // Generate new token
    const token = generateToken(admin._id);

    res.status(200).json({
        success: true,
        message: 'Password updated successfully',
        data: { token }
    });
});

// @desc    Update admin profile
// @route   PUT /api/auth/profile
// @access  Private
const updateProfile = asyncHandler(async (req, res) => {
    const { name, email } = req.body;

    const updateData = {};
    if (name) updateData.name = name;
    if (email) updateData.email = email;

    const admin = await Admin.findByIdAndUpdate(
        req.admin._id,
        updateData,
        { new: true, runValidators: true }
    );

    res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: {
            id: admin._id,
            email: admin.email,
            name: admin.name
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
            admin: {
                id: req.admin._id,
                email: req.admin.email,
                name: req.admin.name
            }
        }
    });
});

module.exports = {
    login,
    getMe,
    updatePassword,
    updateProfile,
    verifyToken
};
