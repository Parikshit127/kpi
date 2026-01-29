const { KPI, Employee } = require('../models');
const { asyncHandler } = require('../middleware');

// @desc    Get all KPIs
// @route   GET /api/kpis
// @access  Private
const getKpis = asyncHandler(async (req, res) => {
    const { category, frequency, isActive, search } = req.query;

    // Build query
    let query = {
        // Show system defaults + KPIs created by this admin
        $or: [
            { isSystemDefault: true },
            { admin: req.user.roleType === 'admin' ? req.user._id : req.user.admin }
        ]
    };

    if (category) query.category = category;
    if (frequency) query.frequency = frequency;
    if (isActive !== undefined) query.isActive = isActive === 'true';
    if (search) {
        query.$and = [
            // Current query conditions
            query.$or ? { $or: query.$or } : {},
            // Search condition
            {
                $or: [
                    { name: { $regex: search, $options: 'i' } },
                    { description: { $regex: search, $options: 'i' } }
                ]
            }
        ];
        // Clean up the temporary struct (slightly redundant but safe)
        delete query.$or;
        // Re-construct properly for mongoose
        // Actually simplest is:
        query = {
            $and: [
                {
                    $or: [
                        { isSystemDefault: true },
                        { admin: req.user.roleType === 'admin' ? req.user._id : req.user.admin }
                    ]
                },
                {
                    $or: [
                        { name: { $regex: search, $options: 'i' } },
                        { description: { $regex: search, $options: 'i' } }
                    ]
                }
            ]
        };
        if (category) query.category = category;
        if (frequency) query.frequency = frequency;
        if (isActive !== undefined) query.isActive = isActive === 'true';
    }

    const kpis = await KPI.find(query).sort({ category: 1, order: 1 });

    // Group by category for better organization
    const grouped = kpis.reduce((acc, kpi) => {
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
        count: kpis.length,
        data: kpis,
        grouped: Object.values(grouped)
    });
});

// @desc    Get single KPI
// @route   GET /api/kpis/:id
// @access  Private
const getKpi = asyncHandler(async (req, res) => {
    const kpi = await KPI.findOne({
        _id: req.params.id,
        $or: [
            { isSystemDefault: true },
            { admin: req.user.roleType === 'admin' ? req.user._id : req.user.admin }
        ]
    });

    if (!kpi) {
        return res.status(404).json({
            success: false,
            message: 'KPI not found'
        });
    }

    // Get employees assigned to this KPI (scoped to admin)
    const adminId = req.user.roleType === 'admin' ? req.user._id : req.user.admin;
    const assignedEmployees = await Employee.find({
        assignedKpis: kpi._id,
        status: 'active',
        admin: adminId
    }).select('name role');

    res.status(200).json({
        success: true,
        data: {
            ...kpi.toObject(),
            assignedEmployees
        }
    });
});

// @desc    Create KPI
// @route   POST /api/kpis
// @access  Private
const createKpi = asyncHandler(async (req, res) => {
    // Only admins can create KPIs
    if (req.user.roleType !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Only Team Leads (Admins) can create KPIs'
        });
    }

    const {
        name,
        description,
        category,
        measurementType,
        target,
        weight,
        frequency,
        displayConfig
    } = req.body;

    // Validate weight (total weights shouldn't exceed 100 per category ideally)
    const existingKpis = await KPI.find({
        category,
        isActive: true,
        $or: [{ isSystemDefault: true }, { admin: req.user._id }]
    });
    const totalWeight = existingKpis.reduce((sum, k) => sum + k.weight, 0);

    if (totalWeight + (weight || 10) > 100) {
        console.warn(`Warning: Total weight for ${category} category exceeds 100`);
    }

    // Get the next order number
    const lastKpi = await KPI.findOne({ category }).sort({ order: -1 });
    const order = lastKpi ? lastKpi.order + 1 : 1;

    const kpi = await KPI.create({
        name,
        description,
        category,
        measurementType,
        target,
        weight: weight || 10,
        frequency: frequency || 'daily',
        displayConfig,
        order,
        isSystemDefault: false,
        admin: req.user._id // Assign to creator
    });

    res.status(201).json({
        success: true,
        message: 'KPI created successfully',
        data: kpi
    });
});

// @desc    Update KPI
// @route   PUT /api/kpis/:id
// @access  Private
const updateKpi = asyncHandler(async (req, res) => {
    // Only admins can update KPIs
    if (req.user.roleType !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Only Team Leads (Admins) can update KPIs'
        });
    }

    const {
        name,
        description,
        category,
        measurementType,
        target,
        weight,
        frequency,
        isActive,
        displayConfig
    } = req.body;

    // Ensure we can only update our own KPIs
    let kpi = await KPI.findOne({ _id: req.params.id, admin: req.user._id });

    if (!kpi) {
        // Check if it's a system default KPI
        const systemKpi = await KPI.findOne({ _id: req.params.id, isSystemDefault: true });
        if (systemKpi) {
            return res.status(403).json({
                success: false,
                message: 'Cannot modify system default KPIs. Create a new one instead.'
            });
        }

        return res.status(404).json({
            success: false,
            message: 'KPI not found or not authorized'
        });
    }

    // Update fields
    if (name) kpi.name = name;
    if (description) kpi.description = description;
    if (category) kpi.category = category;
    if (measurementType) kpi.measurementType = measurementType;
    if (target) kpi.target = { ...kpi.target, ...target };
    if (weight !== undefined) kpi.weight = weight;
    if (frequency) kpi.frequency = frequency;
    if (isActive !== undefined) kpi.isActive = isActive;
    if (displayConfig) kpi.displayConfig = { ...kpi.displayConfig, ...displayConfig };

    await kpi.save();

    res.status(200).json({
        success: true,
        message: 'KPI updated successfully',
        data: kpi
    });
});

// @desc    Delete KPI
// @route   DELETE /api/kpis/:id
// @access  Private
const deleteKpi = asyncHandler(async (req, res) => {
    // Only admins can delete KPIs
    if (req.user.roleType !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Only Team Leads (Admins) can delete KPIs'
        });
    }

    // Ensure we can only delete our own KPIs
    const kpi = await KPI.findOne({ _id: req.params.id, admin: req.user._id });

    if (!kpi) {
        // Check if it's a system default KPI
        const systemKpi = await KPI.findOne({ _id: req.params.id, isSystemDefault: true });
        if (systemKpi) {
            return res.status(403).json({
                success: false,
                message: 'Cannot delete system default KPIs.'
            });
        }
        return res.status(404).json({
            success: false,
            message: 'KPI not found or not authorized'
        });
    }

    // Check if KPI is assigned to any employees
    const assignedCount = await Employee.countDocuments({ assignedKpis: kpi._id });

    if (assignedCount > 0) {
        // Instead of deleting, deactivate it
        kpi.isActive = false;
        await kpi.save();

        return res.status(200).json({
            success: true,
            message: `KPI deactivated (assigned to ${assignedCount} employees). Use force=true to delete.`,
            data: kpi
        });
    }

    await kpi.deleteOne();

    res.status(200).json({
        success: true,
        message: 'KPI deleted successfully'
    });
});

// @desc    Toggle KPI active status
// @route   PATCH /api/kpis/:id/toggle
// @access  Private
const toggleKpiStatus = asyncHandler(async (req, res) => {
    // Only admins can toggle KPIs
    if (req.user.roleType !== 'admin') {
        return res.status(403).json({
            success: false,
            message: 'Only Team Leads (Admins) can toggle KPIs'
        });
    }

    const kpi = await KPI.findOne({ _id: req.params.id, admin: req.user._id });

    if (!kpi) {
        return res.status(404).json({
            success: false,
            message: 'KPI not found'
        });
    }

    kpi.isActive = !kpi.isActive;
    await kpi.save();

    res.status(200).json({
        success: true,
        message: `KPI ${kpi.isActive ? 'activated' : 'deactivated'}`,
        data: kpi
    });
});

// @desc    Get KPI categories
// @route   GET /api/kpis/categories
// @access  Private
const getCategories = asyncHandler(async (req, res) => {
    const categories = ['delivery', 'quality', 'stability', 'efficiency', 'impact'];

    const categoriesWithInfo = categories.map(cat => ({
        value: cat,
        ...KPI.getCategoryInfo(cat)
    }));

    res.status(200).json({
        success: true,
        data: categoriesWithInfo
    });
});

// @desc    Bulk assign KPI to multiple employees
// @route   POST /api/kpis/:id/assign
// @access  Private
const bulkAssignKpi = asyncHandler(async (req, res) => {
    const { employeeIds } = req.body;

    if (!employeeIds || !Array.isArray(employeeIds)) {
        return res.status(400).json({
            success: false,
            message: 'Please provide an array of employee IDs'
        });
    }

    const kpi = await KPI.findById(req.params.id);

    if (!kpi) {
        return res.status(404).json({
            success: false,
            message: 'KPI not found'
        });
    }

    // Add KPI to each employee
    const result = await Employee.updateMany(
        { _id: { $in: employeeIds } },
        { $addToSet: { assignedKpis: kpi._id } }
    );

    res.status(200).json({
        success: true,
        message: `KPI assigned to ${result.modifiedCount} employees`,
        data: { modifiedCount: result.modifiedCount }
    });
});

module.exports = {
    getKpis,
    getKpi,
    createKpi,
    updateKpi,
    deleteKpi,
    toggleKpiStatus,
    getCategories,
    bulkAssignKpi
};
