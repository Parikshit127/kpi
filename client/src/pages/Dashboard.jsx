import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI } from '../services/api';
import toast from 'react-hot-toast';
import {
    Users,
    TrendingUp,
    TrendingDown,
    Minus,
    Trophy,
    AlertTriangle,
    Activity,
    Target,
    ArrowRight,
    Loader2,
    ChevronRight
} from 'lucide-react';
import {
    AreaChart,
    Area,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    ResponsiveContainer,
    PieChart,
    Pie,
    Cell
} from 'recharts';
import { format } from 'date-fns';

const COLORS = {
    elite: '#10b981',
    strong: '#3b82f6',
    needs_improvement: '#f59e0b',
    at_risk: '#ef4444'
};

const BAND_LABELS = {
    elite: 'Elite',
    strong: 'Strong',
    needs_improvement: 'Needs Improvement',
    at_risk: 'At Risk'
};

export default function Dashboard() {
    const [loading, setLoading] = useState(true);
    const [data, setData] = useState(null);

    useEffect(() => {
        fetchDashboard();
    }, []);

    const fetchDashboard = async () => {
        try {
            const response = await dashboardAPI.getMain();
            setData(response.data.data);
        } catch (error) {
            toast.error('Failed to load dashboard');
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

    const { teamStats, topPerformers, needsAttention, kpiHealth, trendData, recentEvaluations } = data || {};

    const bandData = teamStats ? [
        { name: 'Elite', value: teamStats.eliteCount, color: COLORS.elite },
        { name: 'Strong', value: teamStats.strongCount, color: COLORS.strong },
        { name: 'Needs Improvement', value: teamStats.needsImprovementCount, color: COLORS.needs_improvement },
        { name: 'At Risk', value: teamStats.atRiskCount, color: COLORS.at_risk },
    ].filter(d => d.value > 0) : [];

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                    title="Total Employees"
                    value={teamStats?.totalEmployees || 0}
                    subtitle={`${teamStats?.activeEmployees || 0} active`}
                    icon={Users}
                    color="primary"
                />
                <StatCard
                    title="Team Average"
                    value={teamStats?.averageScore || 0}
                    subtitle="out of 100"
                    icon={Activity}
                    color="purple"
                    isScore
                />
                <StatCard
                    title="Top Performers"
                    value={teamStats?.eliteCount || 0}
                    subtitle="Elite band"
                    icon={Trophy}
                    color="emerald"
                />
                <StatCard
                    title="Needs Attention"
                    value={(teamStats?.atRiskCount || 0) + (teamStats?.needsImprovementCount || 0)}
                    subtitle="employees"
                    icon={AlertTriangle}
                    color="amber"
                />
            </div>

            {/* Main Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Performance Trend Chart */}
                <div className="lg:col-span-2 card">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold text-white">Performance Trend</h3>
                        <span className="text-sm text-dark-400">Last 7 days</span>
                    </div>
                    <div className="h-72">
                        {trendData && trendData.length > 0 ? (
                            <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={trendData}>
                                    <defs>
                                        <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                                            <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                                    <XAxis
                                        dataKey="date"
                                        stroke="#64748b"
                                        tickFormatter={(value) => format(new Date(value), 'MMM d')}
                                    />
                                    <YAxis stroke="#64748b" domain={[0, 100]} />
                                    <Tooltip
                                        contentStyle={{
                                            backgroundColor: '#1e293b',
                                            border: '1px solid #334155',
                                            borderRadius: '12px',
                                        }}
                                        labelFormatter={(value) => format(new Date(value), 'MMMM d, yyyy')}
                                    />
                                    <Area
                                        type="monotone"
                                        dataKey="avgScore"
                                        stroke="#0ea5e9"
                                        strokeWidth={3}
                                        fillOpacity={1}
                                        fill="url(#colorScore)"
                                    />
                                </AreaChart>
                            </ResponsiveContainer>
                        ) : (
                            <div className="h-full flex items-center justify-center text-dark-400">
                                No trend data available yet
                            </div>
                        )}
                    </div>
                </div>

                {/* Band Distribution */}
                <div className="card">
                    <h3 className="text-lg font-semibold text-white mb-6">Band Distribution</h3>
                    {bandData.length > 0 ? (
                        <>
                            <div className="h-48">
                                <ResponsiveContainer width="100%" height="100%">
                                    <PieChart>
                                        <Pie
                                            data={bandData}
                                            cx="50%"
                                            cy="50%"
                                            innerRadius={50}
                                            outerRadius={80}
                                            paddingAngle={5}
                                            dataKey="value"
                                        >
                                            {bandData.map((entry, index) => (
                                                <Cell key={`cell-${index}`} fill={entry.color} />
                                            ))}
                                        </Pie>
                                        <Tooltip
                                            contentStyle={{
                                                backgroundColor: '#1e293b',
                                                border: '1px solid #334155',
                                                borderRadius: '12px',
                                            }}
                                        />
                                    </PieChart>
                                </ResponsiveContainer>
                            </div>
                            <div className="grid grid-cols-2 gap-2 mt-4">
                                {bandData.map((item) => (
                                    <div key={item.name} className="flex items-center gap-2">
                                        <div
                                            className="w-3 h-3 rounded-full"
                                            style={{ backgroundColor: item.color }}
                                        />
                                        <span className="text-sm text-dark-300">{item.name}</span>
                                        <span className="text-sm font-semibold text-white ml-auto">
                                            {item.value}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </>
                    ) : (
                        <div className="h-48 flex items-center justify-center text-dark-400">
                            No data available yet
                        </div>
                    )}
                </div>
            </div>

            {/* Bottom Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Top Performers */}
                <div className="card">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold text-white">Top Performers</h3>
                        <Link to="/employees" className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1">
                            View all <ChevronRight className="w-4 h-4" />
                        </Link>
                    </div>

                    {topPerformers && topPerformers.length > 0 ? (
                        <div className="space-y-3">
                            {topPerformers.map((performer, index) => (
                                <Link
                                    key={performer.id}
                                    to={`/employees/${performer.id}`}
                                    className="flex items-center gap-4 p-3 rounded-xl hover:bg-dark-700/50 transition-colors"
                                >
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${index === 0 ? 'bg-yellow-500/20 text-yellow-400' :
                                            index === 1 ? 'bg-gray-400/20 text-gray-300' :
                                                index === 2 ? 'bg-amber-600/20 text-amber-500' :
                                                    'bg-dark-700 text-dark-400'
                                        }`}>
                                        {index + 1}
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-white truncate">{performer.name}</p>
                                        <p className="text-sm text-dark-400 truncate">{performer.role}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-bold text-white">{performer.score}</p>
                                        <TrendIndicator trend={performer.trend} />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <EmptyState message="No performance data yet" />
                    )}
                </div>

                {/* Needs Attention */}
                <div className="card">
                    <div className="flex items-center justify-between mb-6">
                        <h3 className="text-lg font-semibold text-white flex items-center gap-2">
                            <AlertTriangle className="w-5 h-5 text-amber-400" />
                            Needs Attention
                        </h3>
                    </div>

                    {needsAttention && needsAttention.length > 0 ? (
                        <div className="space-y-3">
                            {needsAttention.slice(0, 5).map((employee) => (
                                <Link
                                    key={employee.id}
                                    to={`/employees/${employee.id}`}
                                    className="flex items-center gap-4 p-3 rounded-xl hover:bg-dark-700/50 transition-colors border border-transparent hover:border-amber-500/20"
                                >
                                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-amber-500/20 to-red-500/20 flex items-center justify-center">
                                        <span className="text-lg font-bold text-amber-400">
                                            {employee.name.charAt(0)}
                                        </span>
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-white truncate">{employee.name}</p>
                                        <p className="text-sm text-amber-400">{employee.reason}</p>
                                    </div>
                                    <div className="text-right">
                                        <p className="font-bold text-white">{employee.score}</p>
                                        <span className={`badge badge-${employee.band === 'at_risk' ? 'risk' : 'improvement'}`}>
                                            {BAND_LABELS[employee.band]}
                                        </span>
                                    </div>
                                </Link>
                            ))}
                        </div>
                    ) : (
                        <div className="flex flex-col items-center justify-center py-8 text-center">
                            <div className="w-16 h-16 rounded-full bg-emerald-500/20 flex items-center justify-center mb-4">
                                <Trophy className="w-8 h-8 text-emerald-400" />
                            </div>
                            <p className="text-dark-300">All employees performing well!</p>
                            <p className="text-sm text-dark-400 mt-1">No immediate concerns</p>
                        </div>
                    )}
                </div>
            </div>

            {/* KPI Health */}
            <div className="card">
                <div className="flex items-center justify-between mb-6">
                    <h3 className="text-lg font-semibold text-white">KPI Health Overview</h3>
                    <Link to="/kpis" className="text-sm text-primary-400 hover:text-primary-300 flex items-center gap-1">
                        Manage KPIs <ArrowRight className="w-4 h-4" />
                    </Link>
                </div>

                {kpiHealth?.kpis && kpiHealth.kpis.length > 0 ? (
                    <>
                        {/* Summary badges */}
                        <div className="flex gap-4 mb-6">
                            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20">
                                <div className="w-3 h-3 rounded-full bg-emerald-500" />
                                <span className="text-sm text-emerald-400">{kpiHealth.summary.green} Healthy</span>
                            </div>
                            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                                <div className="w-3 h-3 rounded-full bg-amber-500" />
                                <span className="text-sm text-amber-400">{kpiHealth.summary.yellow} Warning</span>
                            </div>
                            <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/10 border border-red-500/20">
                                <div className="w-3 h-3 rounded-full bg-red-500" />
                                <span className="text-sm text-red-400">{kpiHealth.summary.red} Critical</span>
                            </div>
                        </div>

                        {/* KPI Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-3">
                            {kpiHealth.kpis.slice(0, 12).map((kpi) => (
                                <div
                                    key={kpi.id}
                                    className={`p-3 rounded-xl border ${kpi.status === 'green' ? 'bg-emerald-500/5 border-emerald-500/20' :
                                            kpi.status === 'yellow' ? 'bg-amber-500/5 border-amber-500/20' :
                                                kpi.status === 'red' ? 'bg-red-500/5 border-red-500/20' :
                                                    'bg-dark-800 border-dark-700'
                                        }`}
                                >
                                    <div className="flex items-center justify-between mb-2">
                                        <div className={`w-2 h-2 rounded-full ${kpi.status === 'green' ? 'bg-emerald-500' :
                                                kpi.status === 'yellow' ? 'bg-amber-500' :
                                                    kpi.status === 'red' ? 'bg-red-500' :
                                                        'bg-dark-500'
                                            }`} />
                                        <span className="text-xs text-dark-400 capitalize">{kpi.category}</span>
                                    </div>
                                    <p className="text-sm font-medium text-white truncate" title={kpi.name}>
                                        {kpi.name}
                                    </p>
                                    <p className="text-lg font-bold text-white mt-1">
                                        {kpi.avgScore !== null ? `${kpi.avgScore}%` : '-'}
                                    </p>
                                </div>
                            ))}
                        </div>
                    </>
                ) : (
                    <EmptyState message="No KPI data available" />
                )}
            </div>
        </div>
    );
}

// Stat Card Component
function StatCard({ title, value, subtitle, icon: Icon, color, isScore }) {
    const colorClasses = {
        primary: 'from-primary-500 to-primary-600',
        purple: 'from-purple-500 to-purple-600',
        emerald: 'from-emerald-500 to-emerald-600',
        amber: 'from-amber-500 to-amber-600',
    };

    return (
        <div className="card hover:scale-105 transition-transform">
            <div className="flex items-start justify-between">
                <div>
                    <p className="text-dark-400 text-sm">{title}</p>
                    <p className="text-3xl font-bold text-white mt-2">
                        {value}
                        {isScore && <span className="text-lg text-dark-400">/100</span>}
                    </p>
                    <p className="text-sm text-dark-400 mt-1">{subtitle}</p>
                </div>
                <div className={`p-3 rounded-xl bg-gradient-to-br ${colorClasses[color]}`}>
                    <Icon className="w-6 h-6 text-white" />
                </div>
            </div>
        </div>
    );
}

// Trend Indicator
function TrendIndicator({ trend }) {
    if (trend === 'improving') {
        return (
            <span className="flex items-center gap-1 text-xs text-emerald-400">
                <TrendingUp className="w-3 h-3" /> Improving
            </span>
        );
    }
    if (trend === 'declining') {
        return (
            <span className="flex items-center gap-1 text-xs text-red-400">
                <TrendingDown className="w-3 h-3" /> Declining
            </span>
        );
    }
    return (
        <span className="flex items-center gap-1 text-xs text-dark-400">
            <Minus className="w-3 h-3" /> Stable
        </span>
    );
}

// Empty State
function EmptyState({ message }) {
    return (
        <div className="flex flex-col items-center justify-center py-8 text-dark-400">
            <Target className="w-12 h-12 mb-3 opacity-50" />
            <p>{message}</p>
        </div>
    );
}
