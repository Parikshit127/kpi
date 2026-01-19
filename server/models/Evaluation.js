const mongoose = require('mongoose');

const kpiRatingSchema = new mongoose.Schema({
    kpi: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'KPI',
        required: true
    },
    actualValue: {
        type: Number,
        required: true
    },
    score: {
        type: Number,
        required: true,
        min: 0,
        max: 100
    },
    weight: {
        type: Number,
        required: true
    },
    weightedScore: {
        type: Number,
        required: true
    },
    notes: {
        type: String,
        default: ''
    }
});

const evaluationSchema = new mongoose.Schema({
    employee: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Employee',
        required: [true, 'Employee is required']
    },
    evaluationDate: {
        type: Date,
        required: [true, 'Evaluation date is required'],
        default: Date.now
    },
    evaluationType: {
        type: String,
        enum: ['daily', 'weekly', 'monthly'],
        default: 'daily'
    },
    // Individual KPI ratings
    kpiRatings: [kpiRatingSchema],

    // Calculated scores
    scores: {
        rawScore: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        },
        weightedScore: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        },
        normalizedScore: {
            type: Number,
            required: true,
            min: 0,
            max: 100
        }
    },

    // Performance band at time of evaluation
    performanceBand: {
        type: String,
        enum: ['elite', 'strong', 'needs_improvement', 'at_risk'],
        required: true
    },

    // Overall notes for this evaluation
    overallNotes: {
        type: String,
        default: ''
    },

    // Strengths and weaknesses identified
    highlights: {
        strengths: [{ type: String }],
        weaknesses: [{ type: String }],
        suggestions: [{ type: String }]
    },

    // Week/Month identifiers for aggregation
    weekNumber: {
        type: Number
    },
    monthNumber: {
        type: Number
    },
    year: {
        type: Number
    },

    // Flag for weekly/monthly aggregated records
    isAggregated: {
        type: Boolean,
        default: false
    },

    // Source evaluations for aggregated records
    sourceEvaluations: [{
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Evaluation'
    }]
}, {
    timestamps: true
});

// Indexes for efficient querying
evaluationSchema.index({ employee: 1, evaluationDate: -1 });
evaluationSchema.index({ employee: 1, evaluationType: 1, evaluationDate: -1 });
evaluationSchema.index({ employee: 1, year: 1, monthNumber: 1 });
evaluationSchema.index({ employee: 1, year: 1, weekNumber: 1 });
evaluationSchema.index({ evaluationDate: -1 });

// Pre-save middleware to set week/month/year
evaluationSchema.pre('save', function (next) {
    const date = this.evaluationDate;
    this.year = date.getFullYear();
    this.monthNumber = date.getMonth() + 1;

    // Calculate week number (ISO week)
    const startOfYear = new Date(date.getFullYear(), 0, 1);
    const days = Math.floor((date - startOfYear) / (24 * 60 * 60 * 1000));
    this.weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);

    next();
});

// Static method to calculate performance band
evaluationSchema.statics.getPerformanceBand = function (score) {
    if (score >= 90) return 'elite';
    if (score >= 75) return 'strong';
    if (score >= 60) return 'needs_improvement';
    return 'at_risk';
};

// Static method to get band display info
evaluationSchema.statics.getBandInfo = function (band) {
    const bands = {
        elite: { label: 'Elite', color: '#10B981', emoji: '🏆', range: '90-100' },
        strong: { label: 'Strong', color: '#3B82F6', emoji: '💪', range: '75-89' },
        needs_improvement: { label: 'Needs Improvement', color: '#F59E0B', emoji: '⚠️', range: '60-74' },
        at_risk: { label: 'At Risk', color: '#EF4444', emoji: '🚨', range: '<60' }
    };
    return bands[band] || bands.at_risk;
};

// Method to generate summary
evaluationSchema.methods.generateSummary = function () {
    const bandInfo = this.constructor.getBandInfo(this.performanceBand);

    let summary = `Performance Score: ${this.scores.normalizedScore}/100 (${bandInfo.label} ${bandInfo.emoji})\n\n`;

    if (this.highlights.strengths.length > 0) {
        summary += `Strengths:\n${this.highlights.strengths.map(s => `• ${s}`).join('\n')}\n\n`;
    }

    if (this.highlights.weaknesses.length > 0) {
        summary += `Areas for Improvement:\n${this.highlights.weaknesses.map(w => `• ${w}`).join('\n')}\n\n`;
    }

    if (this.highlights.suggestions.length > 0) {
        summary += `Suggestions:\n${this.highlights.suggestions.map(s => `• ${s}`).join('\n')}\n`;
    }

    return summary;
};

module.exports = mongoose.model('Evaluation', evaluationSchema);
