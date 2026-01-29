import { useState, useEffect } from 'react';
import { kpiAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
    Plus,
    Search,
    Edit,
    Trash2,
    X,
    Loader2,
    Target,
    Rocket,
    CheckCircle,
    Zap,
    Shield,
    TrendingUp,
    ToggleLeft,
    ToggleRight,
    Users
} from 'lucide-react';

const CATEGORIES = {
    delivery: { label: 'Delivery & Execution', icon: Rocket, color: '#10b981' },
    quality: { label: 'Quality & Accuracy', icon: CheckCircle, color: '#8b5cf6' },
    efficiency: { label: 'Efficiency & Optimization', icon: Zap, color: '#f59e0b' },
    stability: { label: 'Stability & Reliability', icon: Shield, color: '#3b82f6' },
    impact: { label: 'Impact & Growth', icon: TrendingUp, color: '#ec4899' },
};

const MEASUREMENT_TYPES = [
    { value: 'percentage', label: 'Percentage (0-100%)' },
    { value: 'rating', label: 'Rating (1-5)' },
    { value: 'numeric', label: 'Numeric Value' },
    { value: 'boolean', label: 'Yes/No' },
];

const OPERATORS = [
    { value: 'gte', label: '≥ Greater than or equal' },
    { value: 'lte', label: '≤ Less than or equal' },
    { value: 'eq', label: '= Equal to' },
];

export default function KPIs() {
    const [kpis, setKpis] = useState([]);
    const [grouped, setGrouped] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [editingKpi, setEditingKpi] = useState(null);
    const [saving, setSaving] = useState(false);

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        category: 'delivery',
        measurementType: 'percentage',
        target: {
            value: 90,
            operator: 'gte',
            maxValue: 100,
            ratingScale: { min: 1, max: 5 }
        },
        weight: 10,
        frequency: 'daily',
        displayConfig: {
            unit: '%',
            color: '#3B82F6'
        }
    });

    useEffect(() => {
        fetchKpis();
    }, [categoryFilter, searchQuery]);

    const fetchKpis = async () => {
        try {
            const params = {};
            if (categoryFilter !== 'all') params.category = categoryFilter;
            if (searchQuery) params.search = searchQuery;

            const response = await kpiAPI.getAll(params);
            setKpis(response.data.data);
            setGrouped(response.data.grouped);
        } catch (error) {
            toast.error('Failed to load KPIs');
        } finally {
            setLoading(false);
        }
    };

    const openModal = (kpi = null) => {
        if (kpi) {
            setEditingKpi(kpi);
            setFormData({
                name: kpi.name,
                description: kpi.description,
                category: kpi.category,
                measurementType: kpi.measurementType,
                target: kpi.target,
                weight: kpi.weight,
                frequency: kpi.frequency,
                displayConfig: kpi.displayConfig || { unit: '', color: '#3B82F6' }
            });
        } else {
            setEditingKpi(null);
            setFormData({
                name: '',
                description: '',
                category: 'delivery',
                measurementType: 'percentage',
                target: {
                    value: 90,
                    operator: 'gte',
                    maxValue: 100,
                    ratingScale: { min: 1, max: 5 }
                },
                weight: 10,
                frequency: 'daily',
                displayConfig: {
                    unit: '%',
                    color: '#3B82F6'
                }
            });
        }
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingKpi(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name || !formData.description) {
            toast.error('Please fill in all required fields');
            return;
        }

        setSaving(true);
        try {
            if (editingKpi) {
                await kpiAPI.update(editingKpi._id, formData);
                toast.success('KPI updated successfully');
            } else {
                await kpiAPI.create(formData);
                toast.success('KPI created successfully');
            }
            closeModal();
            fetchKpis();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save KPI');
        } finally {
            setSaving(false);
        }
    };

    const handleToggle = async (kpi) => {
        try {
            await kpiAPI.toggle(kpi._id);
            toast.success(`KPI ${kpi.isActive ? 'deactivated' : 'activated'}`);
            fetchKpis();
        } catch (error) {
            toast.error('Failed to toggle KPI status');
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this KPI?')) return;

        try {
            await kpiAPI.delete(id);
            toast.success('KPI deleted');
            fetchKpis();
        } catch (error) {
            toast.error('Failed to delete KPI');
        }
    };

    const updateUnit = (type) => {
        const units = {
            percentage: '%',
            rating: '/5',
            numeric: '',
            boolean: ''
        };
        setFormData(prev => ({
            ...prev,
            displayConfig: { ...prev.displayConfig, unit: units[type] }
        }));
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header */}
            <div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
                <div className="flex flex-1 gap-3 flex-wrap">
                    {/* Search */}
                    <div className="flex-1 min-w-[200px] max-w-md relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search KPIs..."
                            className="input pl-12"
                        />
                    </div>

                    {/* Category Filter */}
                    <select
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                        className="input w-auto"
                    >
                        <option value="all">All Categories</option>
                        {Object.entries(CATEGORIES).map(([key, cat]) => (
                            <option key={key} value={key}>{cat.label}</option>
                        ))}
                    </select>
                </div>

                <button onClick={() => openModal()} className="btn btn-primary">
                    <Plus className="w-5 h-5" />
                    Create KPI
                </button>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                <div className="card p-4 text-center">
                    <p className="text-3xl font-bold text-white">{kpis.length}</p>
                    <p className="text-sm text-dark-400">Total KPIs</p>
                </div>
                <div className="card p-4 text-center">
                    <p className="text-3xl font-bold text-emerald-400">
                        {kpis.filter(k => k.isActive).length}
                    </p>
                    <p className="text-sm text-dark-400">Active</p>
                </div>
                <div className="card p-4 text-center">
                    <p className="text-3xl font-bold text-purple-400">
                        {kpis.filter(k => k.frequency === 'daily').length}
                    </p>
                    <p className="text-sm text-dark-400">Daily</p>
                </div>
                <div className="card p-4 text-center">
                    <p className="text-3xl font-bold text-blue-400">
                        {kpis.filter(k => k.frequency === 'weekly').length}
                    </p>
                    <p className="text-sm text-dark-400">Weekly</p>
                </div>
                <div className="card p-4 text-center">
                    <p className="text-3xl font-bold text-amber-400">
                        {kpis.filter(k => k.frequency === 'monthly').length}
                    </p>
                    <p className="text-sm text-dark-400">Monthly</p>
                </div>
            </div>

            {/* KPI Grid by Category */}
            {loading ? (
                <div className="flex items-center justify-center h-64">
                    <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
                </div>
            ) : grouped.length === 0 ? (
                <div className="card flex flex-col items-center justify-center py-16">
                    <Target className="w-16 h-16 text-dark-500 mb-4" />
                    <p className="text-lg text-dark-400">No KPIs found</p>
                    <button onClick={() => openModal()} className="btn btn-primary mt-4">
                        <Plus className="w-5 h-5" />
                        Create First KPI
                    </button>
                </div>
            ) : (
                <div className="space-y-8">
                    {grouped.map((group) => {
                        const CategoryIcon = CATEGORIES[group.category]?.icon || Target;
                        const catColor = CATEGORIES[group.category]?.color || '#64748b';

                        return (
                            <div key={group.category} className="space-y-4">
                                {/* Category Header */}
                                <div className="flex items-center gap-3">
                                    <div
                                        className="p-2 rounded-xl"
                                        style={{ backgroundColor: `${catColor}20` }}
                                    >
                                        <CategoryIcon className="w-5 h-5" style={{ color: catColor }} />
                                    </div>
                                    <h3 className="text-lg font-semibold text-white">{group.label}</h3>
                                    <span className="badge bg-dark-700 text-dark-300">
                                        {group.kpis.length} KPIs
                                    </span>
                                </div>

                                {/* KPI Cards */}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                    {group.kpis.map((kpi) => (
                                        <div
                                            key={kpi._id}
                                            className={`card p-5 ${!kpi.isActive ? 'opacity-60' : ''}`}
                                        >
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="flex-1">
                                                    <h4 className="font-semibold text-white">{kpi.name}</h4>
                                                    <p className="text-sm text-dark-400 mt-1 line-clamp-2">
                                                        {kpi.description}
                                                    </p>
                                                </div>
                                                <button
                                                    onClick={() => handleToggle(kpi)}
                                                    className="p-1 hover:bg-dark-700 rounded-lg"
                                                    title={kpi.isActive ? 'Click to deactivate' : 'Click to activate'}
                                                >
                                                    {kpi.isActive ? (
                                                        <ToggleRight className="w-6 h-6 text-emerald-400" />
                                                    ) : (
                                                        <ToggleLeft className="w-6 h-6 text-dark-500" />
                                                    )}
                                                </button>
                                            </div>

                                            {/* KPI Details */}
                                            <div className="grid grid-cols-2 gap-3 mb-4">
                                                <div className="text-center p-2 rounded-lg bg-dark-800/50">
                                                    <p className="text-lg font-bold text-white">
                                                        {kpi.target.value}{kpi.displayConfig?.unit}
                                                    </p>
                                                    <p className="text-xs text-dark-400">Target</p>
                                                </div>
                                                <div className="text-center p-2 rounded-lg bg-dark-800/50">
                                                    <p className="text-lg font-bold text-white">{kpi.weight}%</p>
                                                    <p className="text-xs text-dark-400">Weight</p>
                                                </div>
                                            </div>

                                            {/* Meta & Actions */}
                                            <div className="flex items-center justify-between pt-3 border-t border-dark-700">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-xs px-2 py-1 rounded-full bg-dark-700 text-dark-300 capitalize">
                                                        {kpi.frequency}
                                                    </span>
                                                    <span className="text-xs px-2 py-1 rounded-full bg-dark-700 text-dark-300 capitalize">
                                                        {kpi.measurementType}
                                                    </span>
                                                </div>
                                                <div className="flex items-center gap-1">
                                                    <button
                                                        onClick={() => openModal(kpi)}
                                                        className="p-2 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-white"
                                                    >
                                                        <Edit className="w-4 h-4" />
                                                    </button>
                                                    {!kpi.isSystemDefault && (
                                                        <button
                                                            onClick={() => handleDelete(kpi._id)}
                                                            className="p-2 rounded-lg hover:bg-red-500/20 text-dark-400 hover:text-red-400"
                                                        >
                                                            <Trash2 className="w-4 h-4" />
                                                        </button>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}

            {/* Create/Edit Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal max-w-2xl" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between p-6 border-b border-dark-700">
                            <h2 className="text-xl font-bold text-white">
                                {editingKpi ? 'Edit KPI' : 'Create New KPI'}
                            </h2>
                            <button onClick={closeModal} className="p-2 hover:bg-dark-700 rounded-lg">
                                <X className="w-5 h-5 text-dark-400" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-6">
                            {/* Name & Description */}
                            <div className="grid grid-cols-1 gap-6">
                                <div>
                                    <label className="label">KPI Name *</label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="input"
                                        placeholder="e.g., AI Agent Delivery Rate"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="label">Description *</label>
                                    <textarea
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        className="input min-h-[80px]"
                                        placeholder="Describe what this KPI measures..."
                                        required
                                    />
                                </div>
                            </div>

                            {/* Category & Measurement */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="label">Category</label>
                                    <select
                                        value={formData.category}
                                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                        className="input"
                                    >
                                        {Object.entries(CATEGORIES).map(([key, cat]) => (
                                            <option key={key} value={key}>{cat.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="label">Measurement Type</label>
                                    <select
                                        value={formData.measurementType}
                                        onChange={(e) => {
                                            setFormData({ ...formData, measurementType: e.target.value });
                                            updateUnit(e.target.value);
                                        }}
                                        className="input"
                                    >
                                        {MEASUREMENT_TYPES.map((type) => (
                                            <option key={type.value} value={type.value}>{type.label}</option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            {/* Target & Operator */}
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <div>
                                    <label className="label">Target Value</label>
                                    <input
                                        type="number"
                                        value={formData.target.value}
                                        onChange={(e) => setFormData({
                                            ...formData,
                                            target: { ...formData.target, value: parseFloat(e.target.value) }
                                        })}
                                        onWheel={(e) => e.target.blur()}
                                        className="input"
                                        step="any"
                                    />
                                </div>
                                <div>
                                    <label className="label">Condition</label>
                                    <select
                                        value={formData.target.operator}
                                        onChange={(e) => setFormData({
                                            ...formData,
                                            target: { ...formData.target, operator: e.target.value }
                                        })}
                                        className="input"
                                    >
                                        {OPERATORS.map((op) => (
                                            <option key={op.value} value={op.value}>{op.label}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="label">Unit Display</label>
                                    <input
                                        type="text"
                                        value={formData.displayConfig.unit}
                                        onChange={(e) => setFormData({
                                            ...formData,
                                            displayConfig: { ...formData.displayConfig, unit: e.target.value }
                                        })}
                                        className="input"
                                        placeholder="%, /5, hrs, etc."
                                    />
                                </div>
                            </div>

                            {/* Weight & Frequency */}
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="label">Weight (Impact on Score) - {formData.weight}%</label>
                                    <input
                                        type="range"
                                        value={formData.weight}
                                        onChange={(e) => setFormData({ ...formData, weight: parseInt(e.target.value) })}
                                        min="1"
                                        max="30"
                                        className="w-full h-2 bg-dark-700 rounded-lg appearance-none cursor-pointer"
                                    />
                                    <div className="flex justify-between text-xs text-dark-400 mt-1">
                                        <span>Low (1%)</span>
                                        <span>High (30%)</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="label">Evaluation Frequency</label>
                                    <select
                                        value={formData.frequency}
                                        onChange={(e) => setFormData({ ...formData, frequency: e.target.value })}
                                        className="input"
                                    >
                                        <option value="daily">Daily</option>
                                        <option value="weekly">Weekly</option>
                                        <option value="monthly">Monthly</option>
                                    </select>
                                </div>
                            </div>

                            {/* Actions */}
                            <div className="flex justify-end gap-3 pt-4 border-t border-dark-700">
                                <button type="button" onClick={closeModal} className="btn btn-secondary">
                                    Cancel
                                </button>
                                <button type="submit" disabled={saving} className="btn btn-primary">
                                    {saving ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        editingKpi ? 'Update KPI' : 'Create KPI'
                                    )}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}
