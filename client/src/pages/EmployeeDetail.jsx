import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { employeeAPI, evaluationAPI } from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
    ArrowLeft,
    Calendar,
    Mail,
    Briefcase,
    Building,
    TrendingUp,
    TrendingDown,
    Minus,
    Target,
    Award,
    AlertTriangle,
    Loader2,
    FileText
} from 'lucide-react';
import {
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    BarChart,
    Bar,
    Cell
} from 'recharts';

const BAND_CONFIG = {
    elite: { label: 'Elite', color: '#10b981', emoji: '🏆' },
    strong: { label: 'Strong', color: '#3b82f6', emoji: '💪' },
    needs_improvement: { label: 'Needs Improvement', color: '#f59e0b', emoji: '⚠️' },
    at_risk: { label: 'At Risk', color: '#ef4444', emoji: '🚨' },
    not_rated: { label: 'Not Rated', color: '#64748b', emoji: '📊' },
};

export default function EmployeeDetail() {
    const { id } = useParams();
    const [employee, setEmployee] = useState(null);
    const [performance, setPerformance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('month');

    useEffect(() => {
        fetchData();
    }, [id, period]);

    const fetchData = async () => {
        try {
            const [empRes, perfRes] = await Promise.all([
                employeeAPI.getOne(id),
                employeeAPI.getPerformance(id, period)
            ]);
            setEmployee(empRes.data.data);
            setPerformance(perfRes.data.data);
        } catch (error) {
            toast.error('Failed to load employee details');
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-96">
                <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
            </div>
        );
    }

    if (!employee) {
        return (
            <div className="flex flex-col items-center justify-center h-96">
                <p className="text-dark-400 text-lg">Employee not found</p>
                <Link to="/employees" className="btn btn-primary mt-4">
                    <ArrowLeft className="w-5 h-5" />
                    Back to Employees
                </Link>
            </div>
        );
    }

    const bandInfo = BAND_CONFIG[employee.performanceCache?.performanceBand || 'not_rated'];

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Back button */}
            <Link to="/employees" className="inline-flex items-center gap-2 text-dark-400 hover:text-white transition-colors">
                <ArrowLeft className="w-5 h-5" />
                Back to Employees
            </Link>

            {/* Header Card */}
            <div className="card">
                <div className="flex flex-col md:flex-row gap-6">
                    {/* Avatar & Basic Info */}
                    <div className="flex items-start gap-4">
                        <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-3xl font-bold text-white">
                            {employee.name.charAt(0)}
                        </div>
                        <div>
                            <h1 className="text-2xl font-bold text-white">{employee.name}</h1>
                            <p className="text-dark-400 mt-1">{employee.role}</p>
                            <div className="flex items-center gap-4 mt-3">
                                <span className={`badge ${employee.status === 'active' ? 'badge-active' :
                                        employee.status === 'probation' ? 'bg-amber-500/20 text-amber-400' :
                                            'badge-inactive'
                                    }`}>
                                    {employee.status}
                                </span>
                                <span className="badge" style={{ backgroundColor: `${bandInfo.color}20`, color: bandInfo.color }}>
                                    {bandInfo.emoji} {bandInfo.label}
                                </span>
                            </div>
                        </div>
                    </div>

                    {/* Stats */}
                    <div className="flex-1 grid grid-cols-2 md:grid-cols-4 gap-4 md:ml-auto">
                        <StatBox
                            label="Daily Score"
                            value={employee.performanceCache?.currentDailyScore || 0}
                            icon={Target}
                        />
                        <StatBox
                            label="Weekly Avg"
                            value={employee.performanceCache?.currentWeeklyScore || 0}
                            icon={Calendar}
                        />
                        <StatBox
                            label="Monthly Avg"
                            value={employee.performanceCache?.currentMonthlyScore || 0}
                            icon={Award}
                            highlight
                        />
                        <StatBox
                            label="Trend"
                            value={employee.performanceCache?.trend || 'stable'}
                            icon={employee.performanceCache?.trend === 'improving' ? TrendingUp :
                                employee.performanceCache?.trend === 'declining' ? TrendingDown : Minus}
                            isTrend
                        />
                    </div>
                </div>

                {/* Details */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-6 border-t border-dark-700">
                    {employee.email && (
                        <InfoItem icon={Mail} label="Email" value={employee.email} />
                    )}
                    <InfoItem icon={Briefcase} label="Role" value={employee.role} />
                    <InfoItem icon={Building} label="Department" value={employee.department || 'General'} />
                    <InfoItem
                        icon={Calendar}
                        label="Joined"
                        value={format(new Date(employee.dateJoined), 'MMM d, yyyy')}
                    />
                </div>
            </div>

            {/* Period Selector */}
            <div className="flex gap-2">
                {['week', 'month', 'quarter'].map((p) => (
                    <button
                        key={p}
                        onClick={() => setPeriod(p)}
                        className={`px-4 py-2 rounded-xl text-sm font-medium transition-colors ${period === p
                                ? 'bg-primary-500 text-white'
                                : 'bg-dark-800 text-dark-400 hover:text-white'
                            }`}
                    >
                        {p.charAt(0).toUpperCase() + p.slice(1)}
                    </button>
                ))}
            </div>

            {/* Performance Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Score Timeline */}
                <div className="card">
                    <h3 className="text-lg font-semibold text-white mb-6">Score Timeline</h3>
                    <div className="h-72">
                        {performance?.dailyScores && performance.dailyScores.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <LineChart data={performance.dailyScores}>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                    <XAxis
                                        dataKey="date"
                                        stroke="#64748b"
                                        tickFormatter={(v) => format(new Date(v), 'MMM d')}
                                    />
                                    <YAxis stroke="#64748b" domain={[0, 100]} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: '#1e293b',
                                            border: '1px solid #334155',
                                            borderRadius: '12px',
                                        }}
                                        labelFormatter={(v) => format(new Date(v), 'MMMM d, yyyy')}
                                    />
                                    <Line
                                        type="monotone"
                                        dataKey="score"
                                        stroke="#0ea5e9"
                                        strokeWidth={3}
                                        dot={{ fill: '#0ea5e9', strokeWidth: 2, r: 4 }}
                                        activeDot={{ r: 6 }}
                                    />
                                </LineChart>
                            </ResponsiveContainer>
                        ) : (
                            <EmptyChart message="No evaluation data for this period" />
                        )}
                    </div>
                </div>

                {/* KPI Breakdown */}
                <div className="card">
                    <h3 className="text-lg font-semibold text-white mb-6">KPI Breakdown</h3>
                    <div className="h-72">
                        {performance?.kpiBreakdown && performance.kpiBreakdown.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={performance.kpiBreakdown} layout="vertical">
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                    <XAxis type="number" domain={[0, 100]} stroke="#64748b" />
                                    <YAxis
                                        type="category"
                                        dataKey="name"
                                        stroke="#64748b"
                                        width={120}
                                        tick={{ fontSize: 12 }}
                                    />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: '#1e293b',
                                            border: '1px solid #334155',
                                            borderRadius: '12px',
                                        }}
                                    />
                                    <Bar dataKey="avgScore" radius={[0, 4, 4, 0]}>
                                        {performance.kpiBreakdown.map((entry, index) => (
                                            <Cell
                                                key={index}
                                                fill={
                                                    entry.avgScore >= 90 ? '#10b981' :
                                                        entry.avgScore >= 75 ? '#3b82f6' :
                                                            entry.avgScore >= 60 ? '#f59e0b' :
                                                                '#ef4444'
                                                }
                                            />
                                        ))}
                                    </Bar>
                                </BarChart>
                            </ResponsiveContainer>
                        ) : (
                            <EmptyChart message="No KPI data available" />
                        )}
                    </div>
                </div>
            </div>

            {/* Performance Summary */}
            {performance?.summary && (
                <div className="card">
                    <h3 className="text-lg font-semibold text-white mb-6">Performance Summary</h3>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
                        <SummaryItem label="Total Evaluations" value={performance.summary.totalEvaluations} />
                        <SummaryItem label="Average Score" value={`${performance.summary.averageScore}/100`} />
                        <SummaryItem label="Highest Score" value={performance.summary.highestScore} />
                        <SummaryItem label="Lowest Score" value={performance.summary.lowestScore} />
                        <SummaryItem
                            label="Trend"
                            value={performance.summary.trend}
                            valueClass={
                                performance.summary.trend === 'improving' ? 'text-emerald-400' :
                                    performance.summary.trend === 'declining' ? 'text-red-400' :
                                        'text-dark-300'
                            }
                        />
                    </div>
                </div>
            )}

            {/* Assigned KPIs */}
            <div className="card">
                <h3 className="text-lg font-semibold text-white mb-6">
                    Assigned KPIs ({employee.assignedKpis?.length || 0})
                </h3>
                {employee.assignedKpis && employee.assignedKpis.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {employee.assignedKpis.map((kpi) => (
                            <div
                                key={kpi._id}
                                className="p-4 rounded-xl bg-dark-800/50 border border-dark-700"
                            >
                                <div className="flex items-start justify-between">
                                    <div>
                                        <p className="font-medium text-white">{kpi.name}</p>
                                        <p className="text-sm text-dark-400 capitalize">
                                            {kpi.category} • {kpi.frequency}
                                        </p>
                                    </div>
                                    <Target className="w-5 h-5 text-primary-400" />
                                </div>
                            </div>
                        ))}
                    </div>
                ) : (
                    <p className="text-dark-400">No KPIs assigned yet</p>
                )}
            </div>

            {/* Notes */}
            {employee.notes && (
                <div className="card">
                    <div className="flex items-center gap-2 mb-4">
                        <FileText className="w-5 h-5 text-dark-400" />
                        <h3 className="text-lg font-semibold text-white">Notes</h3>
                    </div>
                    <p className="text-dark-300 whitespace-pre-wrap">{employee.notes}</p>
                </div>
            )}
        </div>
    );
}

function StatBox({ label, value, icon: Icon, highlight, isTrend }) {
    const getTrendColor = (trend) => {
        if (trend === 'improving') return 'text-emerald-400';
        if (trend === 'declining') return 'text-red-400';
        return 'text-dark-400';
    };

    return (
        <div className={`p-4 rounded-xl ${highlight ? 'bg-primary-500/10 border border-primary-500/20' : 'bg-dark-800/50'}`}>
            <div className="flex items-center justify-between mb-2">
                <span className="text-sm text-dark-400">{label}</span>
                <Icon className={`w-5 h-5 ${highlight ? 'text-primary-400' : isTrend ? getTrendColor(value) : 'text-dark-500'}`} />
            </div>
            <p className={`text-2xl font-bold ${isTrend ? getTrendColor(value) : 'text-white'}`}>
                {isTrend ? (value?.charAt(0).toUpperCase() + value?.slice(1)) : value}
                {!isTrend && typeof value === 'number' && <span className="text-sm text-dark-400">/100</span>}
            </p>
        </div>
    );
}

function InfoItem({ icon: Icon, label, value }) {
    return (
        <div className="flex items-center gap-3">
            <Icon className="w-5 h-5 text-dark-400" />
            <div>
                <p className="text-xs text-dark-400">{label}</p>
                <p className="text-white">{value}</p>
            </div>
        </div>
    );
}

function SummaryItem({ label, value, valueClass = 'text-white' }) {
    return (
        <div className="text-center">
            <p className={`text-2xl font-bold ${valueClass}`}>{value}</p>
            <p className="text-sm text-dark-400 mt-1">{label}</p>
        </div>
    );
}

function EmptyChart({ message }) {
    return (
        <div className="h-full flex items-center justify-center text-dark-400">
            <div className="text-center">
                <Target className="w-12 h-12 mx-auto mb-3 opacity-50" />
                <p>{message}</p>
            </div>
        </div>
    );
}
