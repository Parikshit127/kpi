const jwt = require('jsonwebtoken');
const { Admin } = require('../models');

// Protect routes - verify JWT token
const protect = async (req, res, next) => {
    try {
        let token;

        // Check for token in Authorization header
        if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
            token = req.headers.authorization.split(' ')[1];
        }

        if (!token) {
            return res.status(401).json({
                success: false,
                message: 'Not authorized - No token provided'
            });
        }

        try {
            // Verify token
            const decoded = jwt.verify(token, process.env.JWT_SECRET);

            // Get user from token (check Admin first, then Employee)
            let user = await Admin.findById(decoded.id);
            let role = 'admin';

            if (!user) {
                const { Employee } = require('../models');
                user = await Employee.findById(decoded.id);
                role = 'employee';
            }

            if (!user) {
                return res.status(401).json({
                    success: false,
                    message: 'Not authorized - User not found'
                });
            }

            if ((role === 'admin' && !user.isActive) || (role === 'employee' && user.status !== 'active')) {
                return res.status(401).json({
                    success: false,
                    message: 'Not authorized - Account is deactivated'
                });
            }

            // Attach user to request
            req.user = user;
            req.user.roleType = role; // Explicitly set role type for controllers to check

            // For backward compatibility (if any legacy code relies on req.admin)
            if (role === 'admin') {
                req.admin = user;
            }
            next();
        } catch (error) {
            if (error.name === 'TokenExpiredError') {
                return res.status(401).json({
                    success: false,
                    message: 'Token expired - Please login again'
                });
            }

            return res.status(401).json({
                success: false,
                message: 'Not authorized - Invalid token'
            });
        }
    } catch (error) {
        console.error('Auth middleware error:', error);
        return res.status(500).json({
            success: false,
            message: 'Server error in authentication'
        });
    }
};

// Generate JWT token
const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || '7d'
    });
};

module.exports = { protect, generateToken };
