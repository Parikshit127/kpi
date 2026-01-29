const { Evaluation, Employee, KPI } = require('../models');
const { asyncHandler } = require('../middleware');

// @desc    Create daily evaluation
// @route   POST /api/evaluations
// @access  Private
const createEvaluation = asyncHandler(async (req, res) => {
    const { employeeId, evaluationDate, kpiRatings, overallNotes, evaluationType = 'daily' } = req.body;

    // Validate employee
    const employee = await Employee.findById(employeeId).populate('assignedKpis');

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    // Verify ownership - Only the Team Lead (Admin) of this employee can rate them
    if (req.user.roleType === 'admin' && employee.admin.toString() !== req.user._id.toString()) {
        return res.status(403).json({
            success: false,
            message: 'Not authorized to evaluate this employee'
        });
    }

    if (employee.status !== 'active' && employee.status !== 'probation') {
        return res.status(400).json({
            success: false,
            message: 'Cannot evaluate inactive or terminated employees'
        });
    }

    // Check if evaluation already exists for this period
    const evalDate = new Date(evaluationDate);

    // Construct query based on type
    let duplicateQuery = {
        employee: employeeId,
        evaluationType
    };

    if (evaluationType === 'daily') {
        const dateStart = new Date(evalDate);
        dateStart.setHours(0, 0, 0, 0);
        const dateEnd = new Date(evalDate);
        dateEnd.setHours(23, 59, 59, 999);
        duplicateQuery.evaluationDate = { $gte: dateStart, $lte: dateEnd };
    } else if (evaluationType === 'weekly') {
        // Calculate week number manually to match schema logic or just use date range for that week
        const startOfYear = new Date(evalDate.getFullYear(), 0, 1);
        const days = Math.floor((evalDate - startOfYear) / (24 * 60 * 60 * 1000));
        const weekNumber = Math.ceil((days + startOfYear.getDay() + 1) / 7);
        duplicateQuery.year = evalDate.getFullYear();
        duplicateQuery.weekNumber = weekNumber;
    } else if (evaluationType === 'monthly') {
        duplicateQuery.year = evalDate.getFullYear();
        duplicateQuery.monthNumber = evalDate.getMonth() + 1;
    }

    const existingEval = await Evaluation.findOne(duplicateQuery);

    if (existingEval) {
        return res.status(400).json({
            success: false,
            message: 'Evaluation already exists for this date. Use update endpoint instead.',
            existingId: existingEval._id
        });
    }

    // Process KPI ratings
    const processedRatings = [];
    let totalWeight = 0;
    let weightedScoreSum = 0;
    const strengths = [];
    const weaknesses = [];

    for (const rating of kpiRatings) {
        const kpi = await KPI.findById(rating.kpiId);

        if (!kpi) {
            return res.status(400).json({
                success: false,
                message: `KPI not found: ${rating.kpiId}`
            });
        }

        // Calculate score for this KPI
        const score = kpi.calculateScore(rating.actualValue);
        const weightedScore = (score * kpi.weight) / 100;

        processedRatings.push({
            kpi: kpi._id,
            actualValue: rating.actualValue,
            score,
            weight: kpi.weight,
            weightedScore,
            notes: rating.notes || ''
        });

        totalWeight += kpi.weight;
        weightedScoreSum += weightedScore;

        // Identify strengths and weaknesses
        if (score >= 90) {
            strengths.push(`${kpi.name}: ${score}%`);
        } else if (score < 60) {
            weaknesses.push(`${kpi.name}: ${score}%`);
        }
    }

    // Calculate final scores
    // Total score is simple average of individual KPI scores (all out of 100)
    const avgScore = processedRatings.length > 0
        ? Math.round(processedRatings.reduce((sum, r) => sum + r.score, 0) / processedRatings.length)
        : 0;

    const rawScore = avgScore;
    const weightedScore = avgScore; // Weights are ignored as per requirement
    const normalizedScore = avgScore;

    const performanceBand = Evaluation.getPerformanceBand(normalizedScore);

    // Create evaluation
    const evaluation = await Evaluation.create({
        employee: employeeId,
        evaluationDate: evalDate,
        evaluationType,
        kpiRatings: processedRatings,
        scores: {
            rawScore,
            weightedScore,
            normalizedScore
        },
        performanceBand,
        overallNotes: overallNotes || '',
        highlights: {
            strengths: strengths.slice(0, 5),
            weaknesses: weaknesses.slice(0, 5),
            suggestions: []
        }
    });

    // Update employee performance cache
    await updateEmployeePerformanceCache(employee);

    await evaluation.populate('kpiRatings.kpi', 'name category displayConfig');

    res.status(201).json({
        success: true,
        message: 'Evaluation created successfully',
        data: evaluation
    });
});

// @desc    Update evaluation
// @route   PUT /api/evaluations/:id
// @access  Private
const updateEvaluation = asyncHandler(async (req, res) => {
    const { kpiRatings, overallNotes } = req.body;

    let evaluation = await Evaluation.findById(req.params.id).populate('employee');

    if (!evaluation) {
        return res.status(404).json({
            success: false,
            message: 'Evaluation not found'
        });
    }

    // Process updated KPI ratings
    if (kpiRatings && kpiRatings.length > 0) {
        const processedRatings = [];
        let totalWeight = 0;
        let weightedScoreSum = 0;
        const strengths = [];
        const weaknesses = [];

        for (const rating of kpiRatings) {
            const kpi = await KPI.findById(rating.kpiId);
            if (!kpi) continue;

            const score = kpi.calculateScore(rating.actualValue);
            const weightedScore = (score * kpi.weight) / 100;

            processedRatings.push({
                kpi: kpi._id,
                actualValue: rating.actualValue,
                score,
                weight: kpi.weight,
                weightedScore,
                notes: rating.notes || ''
            });

            totalWeight += kpi.weight;
            weightedScoreSum += weightedScore;

            if (score >= 90) strengths.push(`${kpi.name}: ${score}%`);
            else if (score < 60) weaknesses.push(`${kpi.name}: ${score}%`);
        }

        // Recalculate scores - simple average
        const avgScore = processedRatings.length > 0
            ? Math.round(processedRatings.reduce((sum, r) => sum + r.score, 0) / processedRatings.length)
            : 0;

        const rawScore = avgScore;
        const weightedScore = avgScore;
        const normalizedScore = avgScore;

        evaluation.kpiRatings = processedRatings;
        evaluation.scores = { rawScore, weightedScore, normalizedScore };
        evaluation.performanceBand = Evaluation.getPerformanceBand(normalizedScore);
        evaluation.highlights = {
            strengths: strengths.slice(0, 5),
            weaknesses: weaknesses.slice(0, 5),
            suggestions: []
        };
    }

    if (overallNotes !== undefined) {
        evaluation.overallNotes = overallNotes;
    }

    await evaluation.save();

    // Update employee cache
    const employee = await Employee.findById(evaluation.employee);
    if (employee) {
        await updateEmployeePerformanceCache(employee);
    }

    await evaluation.populate('kpiRatings.kpi', 'name category displayConfig');

    res.status(200).json({
        success: true,
        message: 'Evaluation updated successfully',
        data: evaluation
    });
});

// @desc    Get evaluations
// @route   GET /api/evaluations
// @access  Private
const getEvaluations = asyncHandler(async (req, res) => {
    const { employeeId, startDate, endDate, evaluationType = 'daily', limit = 50 } = req.query;

    // Build query
    let query = { evaluationType };

    if (employeeId) {
        query.employee = employeeId;
    }

    if (startDate || endDate) {
        query.evaluationDate = {};
        if (startDate) query.evaluationDate.$gte = new Date(startDate);
        if (endDate) query.evaluationDate.$lte = new Date(endDate);
    }

    const evaluations = await Evaluation.find(query)
        .populate('employee', 'name role')
        .populate('kpiRatings.kpi', 'name category')
        .sort({ evaluationDate: -1 })
        .limit(parseInt(limit));

    res.status(200).json({
        success: true,
        count: evaluations.length,
        data: evaluations
    });
});

// @desc    Get single evaluation
// @route   GET /api/evaluations/:id
// @access  Private
const getEvaluation = asyncHandler(async (req, res) => {
    const evaluation = await Evaluation.findById(req.params.id)
        .populate('employee', 'name role department')
        .populate('kpiRatings.kpi', 'name description category measurementType target displayConfig');

    if (!evaluation) {
        return res.status(404).json({
            success: false,
            message: 'Evaluation not found'
        });
    }

    res.status(200).json({
        success: true,
        data: evaluation
    });
});

// @desc    Delete evaluation
// @route   DELETE /api/evaluations/:id
// @access  Private
const deleteEvaluation = asyncHandler(async (req, res) => {
    const evaluation = await Evaluation.findById(req.params.id).populate('employee');

    if (!evaluation) {
        return res.status(404).json({
            success: false,
            message: 'Evaluation not found'
        });
    }

    const employeeId = evaluation.employee;
    await evaluation.deleteOne();

    // Update employee cache
    const employee = await Employee.findById(employeeId);
    if (employee) {
        await updateEmployeePerformanceCache(employee);
    }

    res.status(200).json({
        success: true,
        message: 'Evaluation deleted successfully'
    });
});

// @desc    Get employee's assigned KPIs for rating
// @route   GET /api/evaluations/employee/:employeeId/kpis
// @access  Private
const getEmployeeKpisForRating = asyncHandler(async (req, res) => {
    const { frequency = 'daily' } = req.query;

    const employee = await Employee.findById(req.params.employeeId)
        .populate({
            path: 'assignedKpis',
            match: { isActive: true, frequency },
            select: 'name description category measurementType target weight frequency displayConfig'
        });

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    // Group KPIs by category
    const grouped = employee.assignedKpis.reduce((acc, kpi) => {
        const cat = kpi.category;
        if (!acc[cat]) {
            acc[cat] = {
                ...KPI.getCategoryInfo(cat),
                category: cat,
                kpis: []
            };
        }
        acc[cat].kpis.push(kpi);
        return acc;
    }, {});

    res.status(200).json({
        success: true,
        data: {
            employee: {
                id: employee._id,
                name: employee.name,
                role: employee.role
            },
            kpis: employee.assignedKpis,
            grouped: Object.values(grouped),
            frequency
        }
    });
});

// @desc    Get aggregated weekly/monthly evaluations
// @route   GET /api/evaluations/aggregate/:employeeId
// @access  Private
const getAggregatedEvaluations = asyncHandler(async (req, res) => {
    const { type = 'weekly' } = req.query;
    const employeeId = req.params.employeeId;

    const now = new Date();
    const year = now.getFullYear();

    let groupField, dateRange;

    if (type === 'weekly') {
        groupField = { year: '$year', week: '$weekNumber' };
        // Last 12 weeks
        dateRange = new Date(now.getTime() - 12 * 7 * 24 * 60 * 60 * 1000);
    } else {
        groupField = { year: '$year', month: '$monthNumber' };
        // Last 12 months
        dateRange = new Date(now.getFullYear() - 1, now.getMonth(), 1);
    }

    const aggregated = await Evaluation.aggregate([
        {
            $match: {
                employee: employee._id ? employee._id : mongoose.Types.ObjectId(employeeId),
                evaluationType: 'daily',
                evaluationDate: { $gte: dateRange }
            }
        },
        {
            $group: {
                _id: groupField,
                avgScore: { $avg: '$scores.normalizedScore' },
                minScore: { $min: '$scores.normalizedScore' },
                maxScore: { $max: '$scores.normalizedScore' },
                count: { $sum: 1 },
                evaluations: { $push: '$_id' }
            }
        },
        {
            $sort: { '_id.year': 1, '_id.week': 1, '_id.month': 1 }
        }
    ]);

    res.status(200).json({
        success: true,
        data: aggregated.map(a => ({
            period: type === 'weekly' ? `Week ${a._id.week}, ${a._id.year}` : `${a._id.month}/${a._id.year}`,
            avgScore: Math.round(a.avgScore),
            minScore: a.minScore,
            maxScore: a.maxScore,
            evaluationCount: a.count,
            performanceBand: Evaluation.getPerformanceBand(Math.round(a.avgScore))
        }))
    });
});

// Helper function to update employee performance cache
async function updateEmployeePerformanceCache(employee) {
    const now = new Date();

    // Get today's evaluation
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    const todayEval = await Evaluation.findOne({
        employee: employee._id,
        evaluationType: 'daily',
        evaluationDate: { $gte: todayStart, $lte: todayEnd }
    });

    // Get this week's evaluations
    const weekStart = new Date(now);
    weekStart.setDate(now.getDate() - now.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const weekEvals = await Evaluation.find({
        employee: employee._id,
        evaluationType: 'daily',
        evaluationDate: { $gte: weekStart, $lte: now }
    });

    // Get this month's evaluations
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const monthEvals = await Evaluation.find({
        employee: employee._id,
        evaluationType: 'daily',
        evaluationDate: { $gte: monthStart, $lte: now }
    });

    // Calculate scores
    const dailyScore = todayEval ? todayEval.scores.normalizedScore : 0;
    const weeklyScore = weekEvals.length > 0
        ? Math.round(weekEvals.reduce((sum, e) => sum + e.scores.normalizedScore, 0) / weekEvals.length)
        : 0;
    const monthlyScore = monthEvals.length > 0
        ? Math.round(monthEvals.reduce((sum, e) => sum + e.scores.normalizedScore, 0) / monthEvals.length)
        : 0;

    // Calculate trend
    let trend = 'stable';
    if (monthEvals.length >= 5) {
        const scores = monthEvals.map(e => e.scores.normalizedScore);
        const firstHalf = scores.slice(0, Math.floor(scores.length / 2));
        const secondHalf = scores.slice(Math.floor(scores.length / 2));
        const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

        if (secondAvg - firstAvg > 5) trend = 'improving';
        else if (firstAvg - secondAvg > 5) trend = 'declining';
    }

    await employee.updatePerformanceCache(dailyScore, weeklyScore, monthlyScore, trend);
}

module.exports = {
    createEvaluation,
    updateEvaluation,
    getEvaluations,
    getEvaluation,
    deleteEvaluation,
    getEmployeeKpisForRating,
    getAggregatedEvaluations
};
