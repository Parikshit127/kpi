const mongoose = require('mongoose');

const kpiSchema = new mongoose.Schema({
    name: {
        type: String,
        required: [true, 'KPI name is required'],
        trim: true
    },
    description: {
        type: String,
        required: [true, 'KPI description is required']
    },
    category: {
        type: String,
        required: [true, 'Category is required'],
        enum: ['delivery', 'quality', 'efficiency', 'stability', 'impact'],
        lowercase: true
    },
    measurementType: {
        type: String,
        required: [true, 'Measurement type is required'],
        enum: ['percentage', 'rating', 'numeric', 'boolean'],
        lowercase: true
    },
    // Target configuration based on measurement type
    target: {
        value: {
            type: Number,
            required: [true, 'Target value is required']
        },
        operator: {
            type: String,
            enum: ['gte', 'lte', 'eq', 'gt', 'lt'],
            default: 'gte'
        },
        // For percentage type
        maxValue: {
            type: Number,
            default: 100
        },
        // For rating type
        ratingScale: {
            min: { type: Number, default: 1 },
            max: { type: Number, default: 5 }
        },
        // For boolean type (true = 1, false = 0)
        booleanTarget: {
            type: Boolean,
            default: true
        }
    },
    weight: {
        type: Number,
        required: [true, 'Weight is required'],
        min: 0,
        max: 100,
        default: 10
    },
    frequency: {
        type: String,
        required: [true, 'Evaluation frequency is required'],
        enum: ['daily', 'weekly', 'monthly'],
        default: 'daily'
    },
    isActive: {
        type: Boolean,
        default: true
    },
    // UI Configuration
    displayConfig: {
        icon: { type: String, default: 'chart-bar' },
        color: { type: String, default: '#3B82F6' },
        unit: { type: String, default: '' }
    },
    // For preloaded KPIs
    isSystemDefault: {
        type: Boolean,
        default: false
    },
    order: {
        type: Number,
        default: 0
    },
    // Link to the Team Lead (Admin) who created this KPI
    // Null for system-wide default KPIs
    admin: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Admin',
        default: null
    }
}, {
    timestamps: true
});

// Indexes
kpiSchema.index({ category: 1, isActive: 1 });
kpiSchema.index({ frequency: 1 });
kpiSchema.index({ name: 'text', description: 'text' });

// Method to calculate score based on actual value
kpiSchema.methods.calculateScore = function (actualValue) {
    const { value: targetValue, operator, maxValue, ratingScale } = this.target;

    let normalizedScore = 0;

    switch (this.measurementType) {
        case 'percentage':
            // Score based on how close to target percentage
            if (operator === 'gte') {
                normalizedScore = Math.min((actualValue / targetValue) * 100, 100);
            } else if (operator === 'lte') {
                normalizedScore = actualValue <= targetValue ? 100 : Math.max(0, 100 - ((actualValue - targetValue) / targetValue) * 100);
            } else {
                normalizedScore = actualValue === targetValue ? 100 : Math.max(0, 100 - Math.abs(actualValue - targetValue));
            }
            break;

        case 'rating':
            // Normalize rating to 0-100 scale
            const ratingRange = ratingScale.max - ratingScale.min;
            const normalizedRating = (actualValue - ratingScale.min) / ratingRange;
            const targetNormalized = (targetValue - ratingScale.min) / ratingRange;
            normalizedScore = Math.min((normalizedRating / targetNormalized) * 100, 100);
            break;

        case 'numeric':
            // Score based on operator
            if (operator === 'gte') {
                normalizedScore = actualValue >= targetValue ? 100 : (actualValue / targetValue) * 100;
            } else if (operator === 'lte') {
                normalizedScore = actualValue <= targetValue ? 100 : Math.max(0, 100 - ((actualValue - targetValue) / targetValue) * 100);
            } else {
                normalizedScore = actualValue === targetValue ? 100 : Math.max(0, 100 - (Math.abs(actualValue - targetValue) / targetValue) * 50);
            }
            break;

        case 'boolean':
            // 100 if matches target, 0 otherwise
            normalizedScore = actualValue === this.target.booleanTarget ? 100 : 0;
            break;
    }

    return Math.round(Math.max(0, Math.min(100, normalizedScore)));
};

// Static method to get category display info
kpiSchema.statics.getCategoryInfo = function (category) {
    const categories = {
        delivery: { label: 'Delivery & Execution', color: '#10B981', icon: 'rocket' },
        quality: { label: 'Quality & Accuracy', color: '#8B5CF6', icon: 'check-circle' },
        efficiency: { label: 'Efficiency & Optimization', color: '#F59E0B', icon: 'zap' },
        stability: { label: 'Stability & Reliability', color: '#3B82F6', icon: 'shield' },
        impact: { label: 'Impact & Growth', color: '#EC4899', icon: 'trending-up' }
    };
    return categories[category] || categories.delivery;
};

module.exports = mongoose.model('KPI', kpiSchema);
