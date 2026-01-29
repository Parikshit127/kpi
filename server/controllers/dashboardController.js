const { Employee, KPI, Evaluation } = require('../models');
const { asyncHandler } = require('../middleware');

// @desc    Get main dashboard data
// @route   GET /api/dashboard
// @access  Private
// @desc    Get main dashboard data
// @route   GET /api/dashboard
// @access  Private
const getDashboard = asyncHandler(async (req, res) => {
    const now = new Date();

    // Get all active employees mapped to this admin
    const adminId = req.user.roleType === 'admin' ? req.user._id : req.user.admin;
    const employees = await Employee.find({
        status: { $in: ['active', 'probation'] },
        admin: adminId
    })
        .select('name role performanceCache status');

    // Team statistics
    const teamStats = {
        totalEmployees: employees.length,
        activeEmployees: employees.filter(e => e.status === 'active').length,
        probationEmployees: employees.filter(e => e.status === 'probation').length,
        averageScore: 0,
        eliteCount: 0,
        strongCount: 0,
        needsImprovementCount: 0,
        atRiskCount: 0
    };

    // Calculate team average and band distribution
    let totalScore = 0;
    let ratedCount = 0;

    employees.forEach(emp => {
        const score = emp.performanceCache.currentMonthlyScore;
        const band = emp.performanceCache.performanceBand;

        if (score > 0) {
            totalScore += score;
            ratedCount++;
        }

        switch (band) {
            case 'elite': teamStats.eliteCount++; break;
            case 'strong': teamStats.strongCount++; break;
            case 'needs_improvement': teamStats.needsImprovementCount++; break;
            case 'at_risk': teamStats.atRiskCount++; break;
        }
    });

    teamStats.averageScore = ratedCount > 0 ? Math.round(totalScore / ratedCount) : 0;

    // Get top performers
    const topPerformers = [...employees]
        .filter(e => e.performanceCache.currentMonthlyScore > 0)
        .sort((a, b) => b.performanceCache.currentMonthlyScore - a.performanceCache.currentMonthlyScore)
        .slice(0, 5)
        .map(e => ({
            id: e._id,
            name: e.name,
            role: e.role,
            score: e.performanceCache.currentMonthlyScore,
            band: e.performanceCache.performanceBand,
            trend: e.performanceCache.trend
        }));

    // Get employees needing attention (at risk or declining)
    const needsAttention = employees
        .filter(e =>
            e.performanceCache.performanceBand === 'at_risk' ||
            e.performanceCache.performanceBand === 'needs_improvement' ||
            e.performanceCache.trend === 'declining'
        )
        .map(e => ({
            id: e._id,
            name: e.name,
            role: e.role,
            score: e.performanceCache.currentMonthlyScore,
            band: e.performanceCache.performanceBand,
            trend: e.performanceCache.trend,
            reason: e.performanceCache.performanceBand === 'at_risk' ? 'Low performance score' :
                e.performanceCache.trend === 'declining' ? 'Declining trend' : 'Needs improvement'
        }));

    // Get available employee IDs for scoping
    const employeeIds = employees.map(e => e._id);

    // Get recent evaluations
    const recentEvaluations = await Evaluation.find({
        evaluationType: 'daily',
        employee: { $in: employeeIds }
    })
        .populate('employee', 'name role')
        .sort({ createdAt: -1 })
        .limit(10)
        .select('employee evaluationDate scores performanceBand');

    // KPI health overview
    // Only fetch KPIs relevant to this admin (system default or owned)
    const kpis = await KPI.find({
        isActive: true,
        $or: [{ isSystemDefault: true }, { admin: adminId }]
    });

    // Get today's date range
    const todayStart = new Date(now);
    todayStart.setHours(0, 0, 0, 0);
    const todayEnd = new Date(now);
    todayEnd.setHours(23, 59, 59, 999);

    // Get today's evaluations for KPI health
    const todayEvals = await Evaluation.find({
        evaluationType: 'daily',
        evaluationDate: { $gte: todayStart, $lte: todayEnd },
        employee: { $in: employeeIds }
    });

    // Calculate KPI health
    const kpiHealth = kpis.map(kpi => {
        const relevantRatings = [];
        todayEvals.forEach(evaluation => {
            const rating = evaluation.kpiRatings.find(r => r.kpi.toString() === kpi._id.toString());
            if (rating) relevantRatings.push(rating.score);
        });

        const avgScore = relevantRatings.length > 0
            ? Math.round(relevantRatings.reduce((a, b) => a + b, 0) / relevantRatings.length)
            : null;

        let status = 'gray'; // No data
        if (avgScore !== null) {
            if (avgScore >= 80) status = 'green';
            else if (avgScore >= 60) status = 'yellow';
            else status = 'red';
        }

        return {
            id: kpi._id,
            name: kpi.name,
            category: kpi.category,
            avgScore,
            status,
            ratingCount: relevantRatings.length
        };
    });

    // Performance trend (last 7 days)
    const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weeklyTrend = await Evaluation.aggregate([
        {
            $match: {
                evaluationType: 'daily',
                evaluationDate: { $gte: weekAgo, $lte: now }
            }
        },
        {
            $group: {
                _id: {
                    year: { $year: '$evaluationDate' },
                    month: { $month: '$evaluationDate' },
                    day: { $dayOfMonth: '$evaluationDate' }
                },
                avgScore: { $avg: '$scores.normalizedScore' },
                count: { $sum: 1 }
            }
        },
        { $sort: { '_id.year': 1, '_id.month': 1, '_id.day': 1 } }
    ]);

    const trendData = weeklyTrend.map(d => ({
        date: `${d._id.year}-${String(d._id.month).padStart(2, '0')}-${String(d._id.day).padStart(2, '0')}`,
        avgScore: Math.round(d.avgScore),
        evaluationCount: d.count
    }));

    res.status(200).json({
        success: true,
        data: {
            teamStats,
            topPerformers,
            needsAttention,
            recentEvaluations: recentEvaluations.map(e => ({
                id: e._id,
                employee: e.employee,
                date: e.evaluationDate,
                score: e.scores.normalizedScore,
                band: e.performanceBand
            })),
            kpiHealth: {
                summary: {
                    green: kpiHealth.filter(k => k.status === 'green').length,
                    yellow: kpiHealth.filter(k => k.status === 'yellow').length,
                    red: kpiHealth.filter(k => k.status === 'red').length,
                    gray: kpiHealth.filter(k => k.status === 'gray').length
                },
                kpis: kpiHealth
            },
            trendData,
            lastUpdated: now
        }
    });
});

// @desc    Get performance leaderboard
// @route   GET /api/dashboard/leaderboard
// @access  Private
const getLeaderboard = asyncHandler(async (req, res) => {
    const { period = 'month' } = req.query;

    const now = new Date();
    let startDate;

    switch (period) {
        case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
        case 'month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
        case 'quarter':
            const quarter = Math.floor(now.getMonth() / 3);
            startDate = new Date(now.getFullYear(), quarter * 3, 1);
            break;
        default:
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // Get admin ID
    const adminId = req.user.roleType === 'admin' ? req.user._id : req.user.admin;

    // Get active employee IDs for this admin
    const employees = await Employee.find({
        status: { $in: ['active', 'probation'] },
        admin: adminId
    }).select('_id');
    const employeeIds = employees.map(e => e._id);

    // Aggregate scores by employee
    const leaderboard = await Evaluation.aggregate([
        {
            $match: {
                evaluationType: 'daily',
                evaluationDate: { $gte: startDate, $lte: now },
                employee: { $in: employeeIds }
            }
        },
        {
            $group: {
                _id: '$employee',
                avgScore: { $avg: '$scores.normalizedScore' },
                evaluationCount: { $sum: 1 },
                bestScore: { $max: '$scores.normalizedScore' },
                worstScore: { $min: '$scores.normalizedScore' }
            }
        },
        { $sort: { avgScore: -1 } }
    ]);

    // Populate employee details
    const populatedLeaderboard = await Employee.populate(leaderboard, {
        path: '_id',
        select: 'name role department status'
    });

    const rankedLeaderboard = populatedLeaderboard
        .filter(item => item._id && item._id.status === 'active')
        .map((item, index) => ({
            rank: index + 1,
            employee: {
                id: item._id._id,
                name: item._id.name,
                role: item._id.role,
                department: item._id.department
            },
            avgScore: Math.round(item.avgScore),
            evaluationCount: item.evaluationCount,
            bestScore: item.bestScore,
            worstScore: item.worstScore,
            performanceBand: Evaluation.getPerformanceBand(Math.round(item.avgScore))
        }));

    res.status(200).json({
        success: true,
        period,
        data: rankedLeaderboard
    });
});

// @desc    Get KPI analytics
// @route   GET /api/dashboard/kpi-analytics
// @access  Private
const getKpiAnalytics = asyncHandler(async (req, res) => {
    const { period = 'month' } = req.query;

    const now = new Date();
    let startDate;

    switch (period) {
        case 'week':
            startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            break;
        case 'month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            break;
        default:
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // Get admin ID
    const adminId = req.user.roleType === 'admin' ? req.user._id : req.user.admin;

    // Get active employee IDs for this admin
    const employees = await Employee.find({
        status: { $in: ['active', 'probation'] },
        admin: adminId
    }).select('_id');
    const employeeIds = employees.map(e => e._id);

    // Get all evaluations in the period for these employees
    const evaluations = await Evaluation.find({
        evaluationType: 'daily',
        evaluationDate: { $gte: startDate, $lte: now },
        employee: { $in: employeeIds }
    }).populate('kpiRatings.kpi', 'name category weight');

    // Aggregate KPI performance
    const kpiPerformance = {};

    evaluations.forEach(evaluation => {
        evaluation.kpiRatings.forEach(rating => {
            if (!rating.kpi) return;

            const kpiId = rating.kpi._id.toString();
            if (!kpiPerformance[kpiId]) {
                kpiPerformance[kpiId] = {
                    id: kpiId,
                    name: rating.kpi.name,
                    category: rating.kpi.category,
                    weight: rating.kpi.weight,
                    scores: [],
                    values: []
                };
            }

            kpiPerformance[kpiId].scores.push(rating.score);
            kpiPerformance[kpiId].values.push(rating.actualValue);
        });
    });

    // Calculate statistics
    const kpiStats = Object.values(kpiPerformance).map(kpi => {
        const scores = kpi.scores;
        const avgScore = scores.length > 0
            ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
            : 0;

        return {
            id: kpi.id,
            name: kpi.name,
            category: kpi.category,
            weight: kpi.weight,
            avgScore,
            minScore: scores.length > 0 ? Math.min(...scores) : 0,
            maxScore: scores.length > 0 ? Math.max(...scores) : 0,
            ratingCount: scores.length,
            status: avgScore >= 80 ? 'green' : avgScore >= 60 ? 'yellow' : 'red'
        };
    });

    // Group by category
    const byCategory = kpiStats.reduce((acc, kpi) => {
        if (!acc[kpi.category]) {
            acc[kpi.category] = {
                ...KPI.getCategoryInfo(kpi.category),
                category: kpi.category,
                kpis: [],
                avgScore: 0
            };
        }
        acc[kpi.category].kpis.push(kpi);
        return acc;
    }, {});

    // Calculate category averages
    Object.values(byCategory).forEach(cat => {
        const scores = cat.kpis.map(k => k.avgScore);
        cat.avgScore = scores.length > 0
            ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
            : 0;
    });

    res.status(200).json({
        success: true,
        period,
        data: {
            overall: kpiStats,
            byCategory: Object.values(byCategory)
        }
    });
});

module.exports = {
    getDashboard,
    getLeaderboard,
    getKpiAnalytics
};
