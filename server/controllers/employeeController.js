const { Employee, KPI, Evaluation } = require('../models');
const { asyncHandler } = require('../middleware');

// @desc    Get all employees
// @route   GET /api/employees
// @access  Private
const getEmployees = asyncHandler(async (req, res) => {
    const { status, search, sortBy = 'name', sortOrder = 'asc' } = req.query;

    // Build query
    // Scope to current admin/team lead
    let query = { admin: req.user.roleType === 'admin' ? req.user._id : req.user.admin };

    if (status && status !== 'all') {
        query.status = status;
    }

    if (search) {
        query.$or = [
            { name: { $regex: search, $options: 'i' } },
            { role: { $regex: search, $options: 'i' } },
            { department: { $regex: search, $options: 'i' } }
        ];
    }

    // Build sort
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const employees = await Employee.find(query)
        .populate('assignedKpis', 'name category frequency')
        .sort(sort);

    // Get performance stats
    const stats = {
        total: employees.length,
        active: employees.filter(e => e.status === 'active').length,
        inactive: employees.filter(e => e.status === 'inactive').length,
        probation: employees.filter(e => e.status === 'probation').length,
        elite: employees.filter(e => e.performanceCache.performanceBand === 'elite').length,
        atRisk: employees.filter(e => e.performanceCache.performanceBand === 'at_risk').length
    };

    res.status(200).json({
        success: true,
        count: employees.length,
        stats,
        data: employees
    });
});

// @desc    Get single employee
// @route   GET /api/employees/:id
// @access  Private
const getEmployee = asyncHandler(async (req, res) => {
    const employee = await Employee.findOne({
        _id: req.params.id,
        // Ensure access rights
        admin: req.user.roleType === 'admin' ? req.user._id : req.user.admin
    }).populate('assignedKpis');

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    // Get recent evaluations
    const recentEvaluations = await Evaluation.find({ employee: employee._id })
        .sort({ evaluationDate: -1 })
        .limit(30)
        .populate('kpiRatings.kpi', 'name category');

    res.status(200).json({
        success: true,
        data: {
            ...employee.toObject(),
            recentEvaluations
        }
    });
});

// @desc    Create employee
// @route   POST /api/employees
// @access  Private
const createEmployee = asyncHandler(async (req, res) => {
    // Only admins can create employees
    if (req.user.roleType !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Only Team Leads (Admins) can create employees'
        });
    }

    const { name, email, role, department, dateJoined, status, notes, assignedKpis, password } = req.body;

    // If no KPIs assigned, get all active daily KPIs by default (scoped + system)
    let kpisToAssign = assignedKpis;
    if (!kpisToAssign || kpisToAssign.length === 0) {
        const defaultKpis = await KPI.find({
            isActive: true,
            frequency: 'daily',
            $or: [{ isSystemDefault: true }, { admin: req.user._id }]
        }).select('_id');
        kpisToAssign = defaultKpis.map(k => k._id);
    }

    const employee = await Employee.create({
        name,
        email,
        password: password || 'Employee@123', // Default password if not provided
        role,
        department,
        admin: req.user._id, // Assign to current admin
        dateJoined: dateJoined || new Date(),
        status: status || 'active',
        notes,
        assignedKpis: kpisToAssign
    });

    await employee.populate('assignedKpis', 'name category frequency');

    res.status(201).json({
        success: true,
        message: 'Employee created successfully',
        data: employee
    });
});

// @desc    Update employee
// @route   PUT /api/employees/:id
// @access  Private
const updateEmployee = asyncHandler(async (req, res) => {
    // Only admins can update their employees
    if (req.user.roleType !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Only Team Leads (Admins) can update employees'
        });
    }

    const { name, email, role, department, dateJoined, status, notes, assignedKpis } = req.body;

    let employee = await Employee.findOne({ _id: req.params.id, admin: req.user._id });

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    // Update fields
    if (name) employee.name = name;
    if (email !== undefined) employee.email = email;
    if (role) employee.role = role;
    if (department) employee.department = department;
    if (dateJoined) employee.dateJoined = dateJoined;
    if (status) employee.status = status;
    if (notes !== undefined) employee.notes = notes;
    if (assignedKpis) employee.assignedKpis = assignedKpis;

    await employee.save();
    await employee.populate('assignedKpis', 'name category frequency');

    res.status(200).json({
        success: true,
        message: 'Employee updated successfully',
        data: employee
    });
});

// @desc    Delete employee
// @route   DELETE /api/employees/:id
// @access  Private
const deleteEmployee = asyncHandler(async (req, res) => {
    // Ensure we can only delete our own employees
    const employee = await Employee.findOne({ _id: req.params.id, admin: req.user._id });

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    // Delete all evaluations for this employee
    await Evaluation.deleteMany({ employee: employee._id });

    await employee.deleteOne();

    res.status(200).json({
        success: true,
        message: 'Employee and all evaluations deleted successfully'
    });
});

// @desc    Update employee status
// @route   PATCH /api/employees/:id/status
// @access  Private
const updateEmployeeStatus = asyncHandler(async (req, res) => {
    const { status } = req.body;

    if (!['active', 'inactive', 'probation', 'terminated'].includes(status)) {
        return res.status(400).json({
            success: false,
            message: 'Invalid status value'
        });
    }

    const employee = await Employee.findOneAndUpdate(
        { _id: req.params.id, admin: req.user._id },
        { status },
        { new: true }
    );

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    res.status(200).json({
        success: true,
        message: `Employee status updated to ${status}`,
        data: employee
    });
});

// @desc    Assign KPIs to employee
// @route   PUT /api/employees/:id/kpis
// @access  Private
const assignKpis = asyncHandler(async (req, res) => {
    // Only admins can assign KPIs
    if (req.user.roleType !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Only Team Leads (Admins) can assign KPIs'
        });
    }

    const { kpiIds } = req.body;

    if (!kpiIds || !Array.isArray(kpiIds)) {
        return res.status(400).json({
            success: false,
            message: 'Please provide an array of KPI IDs'
        });
    }

    // Validate KPI IDs (scoped + system)
    const validKpis = await KPI.find({
        _id: { $in: kpiIds },
        isActive: true,
        $or: [{ isSystemDefault: true }, { admin: req.user._id }]
    });

    if (validKpis.length !== kpiIds.length) {
        return res.status(400).json({
            success: false,
            message: 'Some KPI IDs are invalid, inactive, or not authorized'
        });
    }

    const employee = await Employee.findOneAndUpdate(
        { _id: req.params.id, admin: req.user._id },
        { assignedKpis: kpiIds },
        { new: true }
    ).populate('assignedKpis', 'name category frequency');

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    res.status(200).json({
        success: true,
        message: 'KPIs assigned successfully',
        data: employee
    });
});

// @desc    Get employee performance summary
// @route   GET /api/employees/:id/performance
// @access  Private
const getEmployeePerformance = asyncHandler(async (req, res) => {
    const { period = 'month' } = req.query;

    const employee = await Employee.findById(req.params.id);

    if (!employee) {
        return res.status(404).json({
            success: false,
            message: 'Employee not found'
        });
    }

    // Calculate date range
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
        case 'year':
            startDate = new Date(now.getFullYear(), 0, 1);
            break;
        default:
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    // Get evaluations for the period
    const evaluations = await Evaluation.find({
        employee: employee._id,
        evaluationDate: { $gte: startDate, $lte: now },
        evaluationType: 'daily'
    }).sort({ evaluationDate: 1 }).populate('kpiRatings.kpi', 'name category');

    // Calculate statistics
    const scores = evaluations.map(e => e.scores.normalizedScore);
    const avgScore = scores.length > 0
        ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)
        : 0;

    // Calculate trend
    let trend = 'stable';
    if (scores.length >= 5) {
        const firstHalf = scores.slice(0, Math.floor(scores.length / 2));
        const secondHalf = scores.slice(Math.floor(scores.length / 2));
        const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
        const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

        if (secondAvg - firstAvg > 5) trend = 'improving';
        else if (firstAvg - secondAvg > 5) trend = 'declining';
    }

    // KPI breakdown
    const kpiBreakdown = {};
    evaluations.forEach(evaluation => {
        evaluation.kpiRatings.forEach(rating => {
            if (rating.kpi) {
                const kpiId = rating.kpi._id.toString();
                if (!kpiBreakdown[kpiId]) {
                    kpiBreakdown[kpiId] = {
                        name: rating.kpi.name,
                        category: rating.kpi.category,
                        scores: [],
                        avgScore: 0
                    };
                }
                kpiBreakdown[kpiId].scores.push(rating.score);
            }
        });
    });

    // Calculate average for each KPI
    Object.keys(kpiBreakdown).forEach(kpiId => {
        const kpiScores = kpiBreakdown[kpiId].scores;
        kpiBreakdown[kpiId].avgScore = Math.round(
            kpiScores.reduce((a, b) => a + b, 0) / kpiScores.length
        );
    });

    res.status(200).json({
        success: true,
        data: {
            employee: {
                id: employee._id,
                name: employee.name,
                role: employee.role
            },
            period,
            summary: {
                totalEvaluations: evaluations.length,
                averageScore: avgScore,
                highestScore: scores.length > 0 ? Math.max(...scores) : 0,
                lowestScore: scores.length > 0 ? Math.min(...scores) : 0,
                trend,
                performanceBand: Evaluation.getPerformanceBand(avgScore)
            },
            dailyScores: evaluations.map(e => ({
                date: e.evaluationDate,
                score: e.scores.normalizedScore,
                band: e.performanceBand
            })),
            kpiBreakdown: Object.values(kpiBreakdown)
        }
    });
});

module.exports = {
    getEmployees,
    getEmployee,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    updateEmployeeStatus,
    assignKpis,
    getEmployeePerformance
};
