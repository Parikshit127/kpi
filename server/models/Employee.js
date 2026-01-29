const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'Employee name is required'],
        trim: true
    },
    email: {
        type: String,
        lowercase: true,
        trim: true,
        sparse: true
    },
    role: {
        type: String,
        required: [true, 'Role/Title is required'],
        trim: true
    },
    department: {
        type: String,
        trim: true,
        default: 'General'
    },
    dateJoined: {
        type: Date,
        required: [true, 'Date joined is required'],
        default: Date.now
    },
    status: {
        type: String,
        enum: ['active', 'inactive', 'probation', 'terminated'],
        default: 'active'
    },
    notes: {
        type: String,
        default: ''
    },
    assignedKpis: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'KPI'
    }],
    // Performance cache for quick dashboard access
    performanceCache: {
        currentDailyScore: { type: Number, default: 0 },
        currentWeeklyScore: { type: Number, default: 0 },
        currentMonthlyScore: { type: Number, default: 0 },
        performanceBand: {
            type: String,
            enum: ['elite', 'strong', 'needs_improvement', 'at_risk', 'not_rated'],
            default: 'not_rated'
        },
        lastEvaluationDate: { type: Date, default: null },
        trend: {
            type: String,
            enum: ['improving', 'stable', 'declining', 'not_rated'],
            default: 'not_rated'
        }
    },
    avatar: {
        type: String,
        default: null
    },
    // Link to the Team Lead (Admin) who manages this employee
    admin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        required: true
    },
    password: {
        type: String,
        required: [true, 'Password is required'],
        minlength: 8,
        select: false
    }
}, {
    timestamps: true
});

// Hash password before saving
employeeSchema.pre('save', async function (next) {
    if (!this.isModified('password')) return next();

    const bcrypt = require('bcryptjs');
    const salt = await bcrypt.genSalt(12);
    this.password = await bcrypt.hash(this.password, salt);
    next();
});

// Compare password method
employeeSchema.methods.comparePassword = async function (candidatePassword) {
    const bcrypt = require('bcryptjs');
    return await bcrypt.compare(candidatePassword, this.password);
};

// Index for faster queries
employeeSchema.index({ status: 1 });
employeeSchema.index({ 'performanceCache.currentMonthlyScore': -1 });
employeeSchema.index({ name: 'text', role: 'text' });

// Virtual for full evaluation history
employeeSchema.virtual('evaluations', {
    ref: 'Evaluation',
    localField: '_id',
    foreignField: 'employee'
});

// Method to calculate performance band
employeeSchema.methods.calculatePerformanceBand = function (score) {
    if (score >= 90) return 'elite';
    if (score >= 75) return 'strong';
    if (score >= 60) return 'needs_improvement';
    return 'at_risk';
};

// Method to update performance cache
employeeSchema.methods.updatePerformanceCache = async function (dailyScore, weeklyScore, monthlyScore, trend) {
    this.performanceCache = {
        currentDailyScore: dailyScore || this.performanceCache.currentDailyScore,
        currentWeeklyScore: weeklyScore || this.performanceCache.currentWeeklyScore,
        currentMonthlyScore: monthlyScore || this.performanceCache.currentMonthlyScore,
        performanceBand: this.calculatePerformanceBand(monthlyScore || dailyScore),
        lastEvaluationDate: new Date(),
        trend: trend || this.performanceCache.trend
    };
    await this.save();
};

module.exports = mongoose.model('Employee', employeeSchema);
