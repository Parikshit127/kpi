const { Employee, Evaluation, KPI } = require('../models');
const { asyncHandler } = require('../middleware');
const PDFDocument = require('pdfkit');
const { Parser } = require('json2csv');

// @desc    Generate daily summary report
// @route   GET /api/reports/daily
// @access  Private
const getDailySummary = asyncHandler(async (req, res) => {
    const { date } = req.query;
    const reportDate = date ? new Date(date) : new Date();

    const dayStart = new Date(reportDate);
    dayStart.setHours(0, 0, 0, 0);
    const dayEnd = new Date(reportDate);
    dayEnd.setHours(23, 59, 59, 999);

    // Get all evaluations for this day
    const evaluations = await Evaluation.find({
        evaluationType: 'daily',
        evaluationDate: { $gte: dayStart, $lte: dayEnd }
    })
        .populate('employee', 'name role department')
        .populate('kpiRatings.kpi', 'name category');

    // Active employees who weren't evaluated
    const evaluatedEmployeeIds = evaluations.map(e => e.employee._id.toString());
    const unevaluatedEmployees = await Employee.find({
        _id: { $nin: evaluatedEmployeeIds },
        status: { $in: ['active', 'probation'] }
    }).select('name role');

    // Calculate summary stats
    const scores = evaluations.map(e => e.scores.normalizedScore);
    const summary = {
        date: reportDate.toISOString().split('T')[0],
        totalEvaluated: evaluations.length,
        unevaluatedCount: unevaluatedEmployees.length,
        averageScore: scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0,
        highestScore: scores.length > 0 ? Math.max(...scores) : 0,
        lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
        bandDistribution: {
            elite: evaluations.filter(e => e.performanceBand === 'elite').length,
            strong: evaluations.filter(e => e.performanceBand === 'strong').length,
            needs_improvement: evaluations.filter(e => e.performanceBand === 'needs_improvement').length,
            at_risk: evaluations.filter(e => e.performanceBand === 'at_risk').length
        }
    };

    // Individual performances
    const performances = evaluations.map(e => ({
        employee: {
            id: e.employee._id,
            name: e.employee.name,
            role: e.employee.role,
            department: e.employee.department
        },
        score: e.scores.normalizedScore,
        band: e.performanceBand,
        bandInfo: Evaluation.getBandInfo(e.performanceBand),
        strengths: e.highlights.strengths,
        weaknesses: e.highlights.weaknesses,
        notes: e.overallNotes
    })).sort((a, b) => b.score - a.score);

    // Plain English summary
    const plainSummary = generatePlainEnglishSummary('daily', summary, performances);

    res.status(200).json({
        success: true,
        data: {
            summary,
            performances,
            unevaluatedEmployees,
            plainSummary
        }
    });
});

// @desc    Generate weekly performance report
// @route   GET /api/reports/weekly
// @access  Private
const getWeeklyReport = asyncHandler(async (req, res) => {
    const { weekOffset = 0 } = req.query;

    const now = new Date();
    const targetWeek = new Date(now.getTime() - weekOffset * 7 * 24 * 60 * 60 * 1000);

    // Get week boundaries (Sunday to Saturday)
    const weekStart = new Date(targetWeek);
    weekStart.setDate(targetWeek.getDate() - targetWeek.getDay());
    weekStart.setHours(0, 0, 0, 0);

    const weekEnd = new Date(weekStart);
    weekEnd.setDate(weekStart.getDate() + 6);
    weekEnd.setHours(23, 59, 59, 999);

    // Get all daily evaluations for the week
    const evaluations = await Evaluation.find({
        evaluationType: 'daily',
        evaluationDate: { $gte: weekStart, $lte: weekEnd }
    })
        .populate('employee', 'name role department')
        .populate('kpiRatings.kpi', 'name category weight');

    // Aggregate by employee
    const employeePerformance = {};

    evaluations.forEach(eval => {
        const empId = eval.employee._id.toString();
        if (!employeePerformance[empId]) {
            employeePerformance[empId] = {
                employee: eval.employee,
                dailyScores: [],
                kpiScores: {},
                strengths: [],
                weaknesses: []
            };
        }

        employeePerformance[empId].dailyScores.push({
            date: eval.evaluationDate,
            score: eval.scores.normalizedScore,
            band: eval.performanceBand
        });

        // Aggregate KPI scores
        eval.kpiRatings.forEach(rating => {
            if (!rating.kpi) return;
            const kpiId = rating.kpi._id.toString();
            if (!employeePerformance[empId].kpiScores[kpiId]) {
                employeePerformance[empId].kpiScores[kpiId] = {
                    name: rating.kpi.name,
                    category: rating.kpi.category,
                    scores: []
                };
            }
            employeePerformance[empId].kpiScores[kpiId].scores.push(rating.score);
        });

        // Collect highlights
        employeePerformance[empId].strengths.push(...eval.highlights.strengths);
        employeePerformance[empId].weaknesses.push(...eval.highlights.weaknesses);
    });

    // Calculate weekly stats
    const weeklyStats = Object.values(employeePerformance).map(emp => {
        const scores = emp.dailyScores.map(d => d.score);
        const avgScore = scores.length > 0
            ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
            : 0;

        // Calculate trend
        let trend = 'stable';
        if (scores.length >= 3) {
            const firstHalf = scores.slice(0, Math.floor(scores.length / 2));
            const secondHalf = scores.slice(Math.floor(scores.length / 2));
            const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
            const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
            if (secondAvg - firstAvg > 5) trend = 'improving';
            else if (firstAvg - secondAvg > 5) trend = 'declining';
        }

        // KPI breakdown
        const kpiBreakdown = Object.values(emp.kpiScores).map(kpi => ({
            name: kpi.name,
            category: kpi.category,
            avgScore: Math.round(kpi.scores.reduce((a, b) => a + b, 0) / kpi.scores.length)
        }));

        return {
            employee: {
                id: emp.employee._id,
                name: emp.employee.name,
                role: emp.employee.role
            },
            evaluationDays: scores.length,
            avgScore,
            bestScore: scores.length > 0 ? Math.max(...scores) : 0,
            worstScore: scores.length > 0 ? Math.min(...scores) : 0,
            trend,
            performanceBand: Evaluation.getPerformanceBand(avgScore),
            kpiBreakdown,
            topStrengths: [...new Set(emp.strengths)].slice(0, 3),
            topWeaknesses: [...new Set(emp.weaknesses)].slice(0, 3),
            dailyScores: emp.dailyScores
        };
    }).sort((a, b) => b.avgScore - a.avgScore);

    // Week summary
    const allScores = weeklyStats.map(e => e.avgScore).filter(s => s > 0);
    const summary = {
        weekStart: weekStart.toISOString().split('T')[0],
        weekEnd: weekEnd.toISOString().split('T')[0],
        totalEmployeesRated: weeklyStats.filter(e => e.evaluationDays > 0).length,
        totalEvaluations: evaluations.length,
        teamAverage: allScores.length > 0 ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0,
        topPerformer: weeklyStats[0] || null,
        needsAttention: weeklyStats.filter(e => e.performanceBand === 'at_risk' || e.trend === 'declining')
    };

    const plainSummary = generatePlainEnglishSummary('weekly', summary, weeklyStats);

    res.status(200).json({
        success: true,
        data: {
            summary,
            employeePerformances: weeklyStats,
            plainSummary
        }
    });
});

// @desc    Generate monthly performance report
// @route   GET /api/reports/monthly
// @access  Private
const getMonthlyReport = asyncHandler(async (req, res) => {
    const { month, year } = req.query;

    const now = new Date();
    const targetMonth = month ? parseInt(month) - 1 : now.getMonth();
    const targetYear = year ? parseInt(year) : now.getFullYear();

    const monthStart = new Date(targetYear, targetMonth, 1);
    const monthEnd = new Date(targetYear, targetMonth + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    // Get all evaluations for the month
    const evaluations = await Evaluation.find({
        evaluationType: 'daily',
        evaluationDate: { $gte: monthStart, $lte: monthEnd }
    })
        .populate('employee', 'name role department dateJoined')
        .populate('kpiRatings.kpi', 'name category weight');

    // Aggregate by employee
    const employeePerformance = {};

    evaluations.forEach(eval => {
        const empId = eval.employee._id.toString();
        if (!employeePerformance[empId]) {
            employeePerformance[empId] = {
                employee: eval.employee,
                dailyScores: [],
                weeklyScores: {},
                kpiScores: {}
            };
        }

        const weekNum = eval.weekNumber;
        if (!employeePerformance[empId].weeklyScores[weekNum]) {
            employeePerformance[empId].weeklyScores[weekNum] = [];
        }
        employeePerformance[empId].weeklyScores[weekNum].push(eval.scores.normalizedScore);
        employeePerformance[empId].dailyScores.push(eval.scores.normalizedScore);

        // KPI aggregation
        eval.kpiRatings.forEach(rating => {
            if (!rating.kpi) return;
            const kpiId = rating.kpi._id.toString();
            if (!employeePerformance[empId].kpiScores[kpiId]) {
                employeePerformance[empId].kpiScores[kpiId] = {
                    name: rating.kpi.name,
                    category: rating.kpi.category,
                    scores: []
                };
            }
            employeePerformance[empId].kpiScores[kpiId].scores.push(rating.score);
        });
    });

    // Calculate monthly stats with consistency factor
    const monthlyStats = Object.values(employeePerformance).map(emp => {
        const scores = emp.dailyScores;
        const avgScore = scores.length > 0
            ? scores.reduce((a, b) => a + b, 0) / scores.length
            : 0;

        // Calculate consistency (lower variance = higher consistency)
        let consistency = 100;
        if (scores.length > 1) {
            const variance = scores.reduce((sum, s) => sum + Math.pow(s - avgScore, 2), 0) / scores.length;
            const stdDev = Math.sqrt(variance);
            consistency = Math.max(0, 100 - stdDev * 2);
        }

        // Monthly score = average * consistency factor
        const monthlyScore = Math.round((avgScore * 0.7 + consistency * 0.3));

        // Weekly breakdown
        const weeklyBreakdown = Object.entries(emp.weeklyScores).map(([week, weekScores]) => ({
            week: parseInt(week),
            avgScore: Math.round(weekScores.reduce((a, b) => a + b, 0) / weekScores.length),
            evaluations: weekScores.length
        }));

        // KPI breakdown
        const kpiBreakdown = Object.values(emp.kpiScores).map(kpi => ({
            name: kpi.name,
            category: kpi.category,
            avgScore: Math.round(kpi.scores.reduce((a, b) => a + b, 0) / kpi.scores.length),
            evaluations: kpi.scores.length
        }));

        return {
            employee: {
                id: emp.employee._id,
                name: emp.employee.name,
                role: emp.employee.role,
                department: emp.employee.department,
                tenure: Math.floor((now - new Date(emp.employee.dateJoined)) / (1000 * 60 * 60 * 24))
            },
            evaluationDays: scores.length,
            avgScore: Math.round(avgScore),
            monthlyScore,
            consistency: Math.round(consistency),
            bestScore: scores.length > 0 ? Math.max(...scores) : 0,
            worstScore: scores.length > 0 ? Math.min(...scores) : 0,
            performanceBand: Evaluation.getPerformanceBand(monthlyScore),
            weeklyBreakdown,
            kpiBreakdown
        };
    }).sort((a, b) => b.monthlyScore - a.monthlyScore);

    // Month summary
    const allScores = monthlyStats.map(e => e.monthlyScore).filter(s => s > 0);
    const summary = {
        month: targetMonth + 1,
        year: targetYear,
        monthName: monthStart.toLocaleString('default', { month: 'long' }),
        totalEmployeesRated: monthlyStats.filter(e => e.evaluationDays > 0).length,
        totalEvaluations: evaluations.length,
        teamAverage: allScores.length > 0 ? Math.round(allScores.reduce((a, b) => a + b, 0) / allScores.length) : 0,
        bandDistribution: {
            elite: monthlyStats.filter(e => e.performanceBand === 'elite').length,
            strong: monthlyStats.filter(e => e.performanceBand === 'strong').length,
            needs_improvement: monthlyStats.filter(e => e.performanceBand === 'needs_improvement').length,
            at_risk: monthlyStats.filter(e => e.performanceBand === 'at_risk').length
        }
    };

    const plainSummary = generatePlainEnglishSummary('monthly', summary, monthlyStats);

    res.status(200).json({
        success: true,
        data: {
            summary,
            employeePerformances: monthlyStats,
            plainSummary
        }
    });
});

// @desc    Export report as CSV
// @route   GET /api/reports/export/csv
// @access  Private
const exportCsv = asyncHandler(async (req, res) => {
    const { type = 'monthly', month, year } = req.query;

    let data;
    let filename;

    const now = new Date();
    const targetMonth = month ? parseInt(month) - 1 : now.getMonth();
    const targetYear = year ? parseInt(year) : now.getFullYear();

    const monthStart = new Date(targetYear, targetMonth, 1);
    const monthEnd = new Date(targetYear, targetMonth + 1, 0);
    monthEnd.setHours(23, 59, 59, 999);

    const evaluations = await Evaluation.find({
        evaluationType: 'daily',
        evaluationDate: { $gte: monthStart, $lte: monthEnd }
    })
        .populate('employee', 'name role department')
        .lean();

    data = evaluations.map(e => ({
        Date: e.evaluationDate.toISOString().split('T')[0],
        Employee: e.employee.name,
        Role: e.employee.role,
        Department: e.employee.department,
        Score: e.scores.normalizedScore,
        Band: e.performanceBand,
        Notes: e.overallNotes || ''
    }));

    filename = `performance_report_${targetYear}_${String(targetMonth + 1).padStart(2, '0')}.csv`;

    const parser = new Parser();
    const csv = parser.parse(data);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=${filename}`);
    res.send(csv);
});

// @desc    Export report as PDF
// @route   GET /api/reports/export/pdf
// @access  Private
const exportPdf = asyncHandler(async (req, res) => {
    const { type = 'monthly', month, year, employeeId } = req.query;

    const now = new Date();
    const targetMonth = month ? parseInt(month) - 1 : now.getMonth();
    const targetYear = year ? parseInt(year) : now.getFullYear();

    const monthStart = new Date(targetYear, targetMonth, 1);
    const monthEnd = new Date(targetYear, targetMonth + 1, 0);

    let query = {
        evaluationType: 'daily',
        evaluationDate: { $gte: monthStart, $lte: monthEnd }
    };

    if (employeeId) {
        query.employee = employeeId;
    }

    const evaluations = await Evaluation.find(query)
        .populate('employee', 'name role department')
        .sort({ evaluationDate: 1 });

    // Create PDF
    const doc = new PDFDocument();
    const chunks = [];

    doc.on('data', chunk => chunks.push(chunk));
    doc.on('end', () => {
        const pdfBuffer = Buffer.concat(chunks);
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', `attachment; filename=performance_report.pdf`);
        res.send(pdfBuffer);
    });

    // PDF Content
    doc.fontSize(20).text('Performance Report', { align: 'center' });
    doc.moveDown();
    doc.fontSize(12).text(`Period: ${monthStart.toLocaleString('default', { month: 'long' })} ${targetYear}`, { align: 'center' });
    doc.moveDown(2);

    if (employeeId && evaluations.length > 0) {
        const emp = evaluations[0].employee;
        doc.fontSize(16).text(`Employee: ${emp.name}`);
        doc.fontSize(10).text(`Role: ${emp.role} | Department: ${emp.department}`);
        doc.moveDown();
    }

    // Summary stats
    const scores = evaluations.map(e => e.scores.normalizedScore);
    const avgScore = scores.length > 0 ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : 0;

    doc.fontSize(14).text('Summary');
    doc.fontSize(10)
        .text(`Total Evaluations: ${evaluations.length}`)
        .text(`Average Score: ${avgScore}/100`)
        .text(`Performance Band: ${Evaluation.getPerformanceBand(avgScore)}`);
    doc.moveDown(2);

    // Daily breakdown
    doc.fontSize(14).text('Daily Evaluations');
    doc.moveDown();

    evaluations.forEach(eval => {
        doc.fontSize(10)
            .text(`${eval.evaluationDate.toISOString().split('T')[0]} - ${eval.employee.name}: ${eval.scores.normalizedScore}/100 (${eval.performanceBand})`);
    });

    doc.end();
});

// Helper function to generate plain English summary
function generatePlainEnglishSummary(type, summary, performances) {
    let text = '';

    if (type === 'daily') {
        text = `📊 **Daily Performance Summary - ${summary.date}**\n\n`;
        text += `Today, ${summary.totalEvaluated} employees were evaluated with an average score of ${summary.averageScore}/100. `;

        if (summary.bandDistribution.elite > 0) {
            text += `${summary.bandDistribution.elite} employee(s) achieved Elite status. `;
        }
        if (summary.bandDistribution.at_risk > 0) {
            text += `⚠️ ${summary.bandDistribution.at_risk} employee(s) are At Risk and need attention. `;
        }
        if (summary.unevaluatedCount > 0) {
            text += `\n\n⏳ ${summary.unevaluatedCount} employees were not evaluated today.`;
        }

        if (performances.length > 0) {
            text += `\n\n🏆 Top Performer: ${performances[0].employee.name} with ${performances[0].score}/100`;
        }
    }

    else if (type === 'weekly') {
        text = `📊 **Weekly Performance Review**\n`;
        text += `Week of ${summary.weekStart} to ${summary.weekEnd}\n\n`;
        text += `${summary.totalEmployeesRated} employees were rated across ${summary.totalEvaluations} evaluations. `;
        text += `Team average: ${summary.teamAverage}/100.\n\n`;

        if (summary.topPerformer) {
            text += `🏆 **Top Performer**: ${summary.topPerformer.employee.name} (${summary.topPerformer.avgScore}/100)\n`;
        }

        if (summary.needsAttention.length > 0) {
            text += `\n⚠️ **Needs Attention** (${summary.needsAttention.length}):\n`;
            summary.needsAttention.slice(0, 3).forEach(emp => {
                text += `- ${emp.employee.name}: ${emp.avgScore}/100 (${emp.trend})\n`;
            });
        }
    }

    else if (type === 'monthly') {
        text = `📊 **Monthly Performance Report - ${summary.monthName} ${summary.year}**\n\n`;
        text += `**Overview**: ${summary.totalEmployeesRated} employees were evaluated across ${summary.totalEvaluations} daily evaluations.\n`;
        text += `**Team Average**: ${summary.teamAverage}/100\n\n`;

        text += `**Performance Distribution**:\n`;
        text += `🏆 Elite: ${summary.bandDistribution.elite}\n`;
        text += `💪 Strong: ${summary.bandDistribution.strong}\n`;
        text += `⚠️ Needs Improvement: ${summary.bandDistribution.needs_improvement}\n`;
        text += `🚨 At Risk: ${summary.bandDistribution.at_risk}\n`;

        if (performances.length > 0) {
            text += `\n**Top 3 Performers**:\n`;
            performances.slice(0, 3).forEach((p, i) => {
                text += `${i + 1}. ${p.employee.name} - ${p.monthlyScore}/100 (Consistency: ${p.consistency}%)\n`;
            });
        }
    }

    return text;
}

module.exports = {
    getDailySummary,
    getWeeklyReport,
    getMonthlyReport,
    exportCsv,
    exportPdf
};
