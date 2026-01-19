import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { employeeAPI, kpiAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
    Plus,
    Search,
    Filter,
    MoreVertical,
    Edit,
    Trash2,
    Eye,
    TrendingUp,
    TrendingDown,
    Minus,
    UserPlus,
    X,
    Loader2,
    Users
} from 'lucide-react';

const STATUS_OPTIONS = [
    { value: 'all', label: 'All Status' },
    { value: 'active', label: 'Active' },
    { value: 'inactive', label: 'Inactive' },
    { value: 'probation', label: 'Probation' },
    { value: 'terminated', label: 'Terminated' },
];

const BAND_CONFIG = {
    elite: { label: 'Elite', class: 'badge-elite' },
    strong: { label: 'Strong', class: 'badge-strong' },
    needs_improvement: { label: 'Needs Improvement', class: 'badge-improvement' },
    at_risk: { label: 'At Risk', class: 'badge-risk' },
    not_rated: { label: 'Not Rated', class: 'bg-dark-700 text-dark-400' },
};

export default function Employees() {
    const [employees, setEmployees] = useState([]);
    const [kpis, setKpis] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [showModal, setShowModal] = useState(false);
    const [editingEmployee, setEditingEmployee] = useState(null);
    const [saving, setSaving] = useState(false);
    const [stats, setStats] = useState(null);

    const [formData, setFormData] = useState({
        name: '',
        email: '',
        role: '',
        department: '',
        dateJoined: new Date().toISOString().split('T')[0],
        status: 'active',
        notes: '',
        assignedKpis: []
    });

    useEffect(() => {
        fetchData();
    }, [statusFilter, searchQuery]);

    const fetchData = async () => {
        try {
            const [empRes, kpiRes] = await Promise.all([
                employeeAPI.getAll({ status: statusFilter, search: searchQuery }),
                kpiAPI.getAll({ isActive: true })
            ]);
            setEmployees(empRes.data.data);
            setStats(empRes.data.stats);
            setKpis(kpiRes.data.data);
        } catch (error) {
            toast.error('Failed to load employees');
        } finally {
            setLoading(false);
        }
    };

    const openModal = (employee = null) => {
        if (employee) {
            setEditingEmployee(employee);
            setFormData({
                name: employee.name,
                email: employee.email || '',
                role: employee.role,
                department: employee.department || '',
                dateJoined: new Date(employee.dateJoined).toISOString().split('T')[0],
                status: employee.status,
                notes: employee.notes || '',
                assignedKpis: employee.assignedKpis?.map(k => k._id) || []
            });
        } else {
            setEditingEmployee(null);
            setFormData({
                name: '',
                email: '',
                role: '',
                department: '',
                dateJoined: new Date().toISOString().split('T')[0],
                status: 'active',
                notes: '',
                assignedKpis: []
            });
        }
        setShowModal(true);
    };

    const closeModal = () => {
        setShowModal(false);
        setEditingEmployee(null);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.name || !formData.role) {
            toast.error('Please fill in required fields');
            return;
        }

        setSaving(true);
        try {
            if (editingEmployee) {
                await employeeAPI.update(editingEmployee._id, formData);
                toast.success('Employee updated successfully');
            } else {
                await employeeAPI.create(formData);
                toast.success('Employee added successfully');
            }
            closeModal();
            fetchData();
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to save employee');
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (id) => {
        if (!confirm('Are you sure you want to delete this employee? This will also delete all their evaluations.')) {
            return;
        }

        try {
            await employeeAPI.delete(id);
            toast.success('Employee deleted');
            fetchData();
        } catch (error) {
            toast.error('Failed to delete employee');
        }
    };

    const toggleKpi = (kpiId) => {
        setFormData(prev => ({
            ...prev,
            assignedKpis: prev.assignedKpis.includes(kpiId)
                ? prev.assignedKpis.filter(id => id !== kpiId)
                : [...prev.assignedKpis, kpiId]
        }));
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Stats */}
            {stats && (
                <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                    <StatBadge label="Total" value={stats.total} color="primary" />
                    <StatBadge label="Active" value={stats.active} color="emerald" />
                    <StatBadge label="Probation" value={stats.probation} color="amber" />
                    <StatBadge label="Inactive" value={stats.inactive} color="gray" />
                    <StatBadge label="Elite" value={stats.elite} color="emerald" />
                    <StatBadge label="At Risk" value={stats.atRisk} color="red" />
                </div>
            )}

            {/* Header */}
            <div className="flex flex-col md:flex-row gap-4 md:items-center md:justify-between">
                <div className="flex flex-1 gap-3">
                    {/* Search */}
                    <div className="flex-1 max-w-md relative">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Search employees..."
                            className="input pl-12"
                        />
                    </div>

                    {/* Filter */}
                    <select
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                        className="input w-auto"
                    >
                        {STATUS_OPTIONS.map(opt => (
                            <option key={opt.value} value={opt.value}>{opt.label}</option>
                        ))}
                    </select>
                </div>

                <button onClick={() => openModal()} className="btn btn-primary">
                    <UserPlus className="w-5 h-5" />
                    Add Employee
                </button>
            </div>

            {/* Table */}
            <div className="card p-0 overflow-hidden">
                {loading ? (
                    <div className="flex items-center justify-center h-64">
                        <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
                    </div>
                ) : employees.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-dark-400">
                        <Users className="w-16 h-16 mb-4 opacity-50" />
                        <p className="text-lg">No employees found</p>
                        <button onClick={() => openModal()} className="btn btn-primary mt-4">
                            <Plus className="w-5 h-5" />
                            Add First Employee
                        </button>
                    </div>
                ) : (
                    <div className="table-container">
                        <table className="table">
                            <thead>
                                <tr>
                                    <th>Employee</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th>Performance</th>
                                    <th>Trend</th>
                                    <th>KPIs</th>
                                    <th className="text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {employees.map((employee) => (
                                    <tr key={employee._id} className="group">
                                        <td>
                                            <Link to={`/employees/${employee._id}`} className="flex items-center gap-3">
                                                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                                                    {employee.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className="font-medium text-white group-hover:text-primary-400 transition-colors">
                                                        {employee.name}
                                                    </p>
                                                    <p className="text-sm text-dark-400">{employee.email || '-'}</p>
                                                </div>
                                            </Link>
                                        </td>
                                        <td>
                                            <p className="text-white">{employee.role}</p>
                                            <p className="text-sm text-dark-400">{employee.department || 'General'}</p>
                                        </td>
                                        <td>
                                            <span className={`badge ${employee.status === 'active' ? 'badge-active' :
                                                    employee.status === 'probation' ? 'bg-amber-500/20 text-amber-400' :
                                                        'badge-inactive'
                                                }`}>
                                                {employee.status}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="flex items-center gap-3">
                                                <div className="w-24">
                                                    <div className="flex justify-between text-sm mb-1">
                                                        <span className="text-dark-400">Score</span>
                                                        <span className="text-white font-medium">
                                                            {employee.performanceCache?.currentMonthlyScore || 0}
                                                        </span>
                                                    </div>
                                                    <div className="performance-bar">
                                                        <div
                                                            className="performance-bar-fill"
                                                            style={{
                                                                width: `${employee.performanceCache?.currentMonthlyScore || 0}%`,
                                                                backgroundColor: getScoreColor(employee.performanceCache?.currentMonthlyScore || 0)
                                                            }}
                                                        />
                                                    </div>
                                                </div>
                                                <span className={`badge ${BAND_CONFIG[employee.performanceCache?.performanceBand || 'not_rated'].class}`}>
                                                    {BAND_CONFIG[employee.performanceCache?.performanceBand || 'not_rated'].label}
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <TrendIndicator trend={employee.performanceCache?.trend} />
                                        </td>
                                        <td>
                                            <span className="text-dark-300">
                                                {employee.assignedKpis?.length || 0} assigned
                                            </span>
                                        </td>
                                        <td>
                                            <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Link
                                                    to={`/employees/${employee._id}`}
                                                    className="p-2 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-white"
                                                >
                                                    <Eye className="w-5 h-5" />
                                                </Link>
                                                <button
                                                    onClick={() => openModal(employee)}
                                                    className="p-2 rounded-lg hover:bg-dark-700 text-dark-400 hover:text-white"
                                                >
                                                    <Edit className="w-5 h-5" />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(employee._id)}
                                                    className="p-2 rounded-lg hover:bg-red-500/20 text-dark-400 hover:text-red-400"
                                                >
                                                    <Trash2 className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={closeModal}>
                    <div className="modal max-w-2xl" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between p-6 border-b border-dark-700">
                            <h2 className="text-xl font-bold text-white">
                                {editingEmployee ? 'Edit Employee' : 'Add New Employee'}
                            </h2>
                            <button onClick={closeModal} className="p-2 hover:bg-dark-700 rounded-lg">
                                <X className="w-5 h-5 text-dark-400" />
                            </button>
                        </div>

                        <form onSubmit={handleSubmit} className="p-6 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div>
                                    <label className="label">Name *</label>
                                    <input
                                        type="text"
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        className="input"
                                        placeholder="John Doe"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="label">Email</label>
                                    <input
                                        type="email"
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                        className="input"
                                        placeholder="john@company.com"
                                    />
                                </div>
                                <div>
                                    <label className="label">Role/Title *</label>
                                    <input
                                        type="text"
                                        value={formData.role}
                                        onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                                        className="input"
                                        placeholder="AI Engineer"
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="label">Department</label>
                                    <input
                                        type="text"
                                        value={formData.department}
                                        onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                        className="input"
                                        placeholder="Engineering"
                                    />
                                </div>
                                <div>
                                    <label className="label">Date Joined</label>
                                    <input
                                        type="date"
                                        value={formData.dateJoined}
                                        onChange={(e) => setFormData({ ...formData, dateJoined: e.target.value })}
                                        className="input"
                                    />
                                </div>
                                <div>
                                    <label className="label">Status</label>
                                    <select
                                        value={formData.status}
                                        onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                                        className="input"
                                    >
                                        <option value="active">Active</option>
                                        <option value="probation">Probation</option>
                                        <option value="inactive">Inactive</option>
                                        <option value="terminated">Terminated</option>
                                    </select>
                                </div>
                            </div>

                            <div>
                                <label className="label">Notes</label>
                                <textarea
                                    value={formData.notes}
                                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                                    className="input min-h-[100px]"
                                    placeholder="Any additional notes..."
                                />
                            </div>

                            <div>
                                <label className="label">Assign KPIs ({formData.assignedKpis.length} selected)</label>
                                <div className="max-h-48 overflow-y-auto border border-dark-700 rounded-xl p-3 space-y-2">
                                    {kpis.map((kpi) => (
                                        <label
                                            key={kpi._id}
                                            className={`flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors ${formData.assignedKpis.includes(kpi._id) ? 'bg-primary-500/20' : 'hover:bg-dark-700'
                                                }`}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={formData.assignedKpis.includes(kpi._id)}
                                                onChange={() => toggleKpi(kpi._id)}
                                                className="w-4 h-4 rounded border-dark-500"
                                            />
                                            <div className="flex-1">
                                                <p className="text-sm text-white">{kpi.name}</p>
                                                <p className="text-xs text-dark-400 capitalize">{kpi.category} • {kpi.frequency}</p>
                                            </div>
                                        </label>
                                    ))}
                                </div>
                            </div>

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
                                        editingEmployee ? 'Update Employee' : 'Add Employee'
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

// Helper Components
function StatBadge({ label, value, color }) {
    const colors = {
        primary: 'bg-primary-500/20 text-primary-400 border-primary-500/30',
        emerald: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
        amber: 'bg-amber-500/20 text-amber-400 border-amber-500/30',
        gray: 'bg-dark-700 text-dark-400 border-dark-600',
        red: 'bg-red-500/20 text-red-400 border-red-500/30',
    };

    return (
        <div className={`px-4 py-3 rounded-xl border ${colors[color]}`}>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs opacity-80">{label}</p>
        </div>
    );
}

function TrendIndicator({ trend }) {
    if (trend === 'improving') {
        return (
            <span className="flex items-center gap-1 text-emerald-400">
                <TrendingUp className="w-4 h-4" />
                <span className="text-sm">Up</span>
            </span>
        );
    }
    if (trend === 'declining') {
        return (
            <span className="flex items-center gap-1 text-red-400">
                <TrendingDown className="w-4 h-4" />
                <span className="text-sm">Down</span>
            </span>
        );
    }
    return (
        <span className="flex items-center gap-1 text-dark-400">
            <Minus className="w-4 h-4" />
            <span className="text-sm">Stable</span>
        </span>
    );
}

function getScoreColor(score) {
    if (score >= 90) return '#10b981';
    if (score >= 75) return '#3b82f6';
    if (score >= 60) return '#f59e0b';
    return '#ef4444';
}
