import { useState, useEffect } from 'react';
import { reportAPI } from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
    Calendar,
    FileText,
    Download,
    ChevronLeft,
    ChevronRight,
    Loader2,
    Trophy,
    AlertTriangle,
    TrendingUp,
    TrendingDown,
    BarChart3,
    Users
} from 'lucide-react';

const TABS = [
    { id: 'daily', label: 'Daily', icon: Calendar },
    { id: 'weekly', label: 'Weekly', icon: BarChart3 },
    { id: 'monthly', label: 'Monthly', icon: FileText },
];

const BAND_CONFIG = {
    elite: { label: 'Elite', color: '#10b981', emoji: '🏆' },
    strong: { label: 'Strong', color: '#3b82f6', emoji: '💪' },
    needs_improvement: { label: 'Needs Improvement', color: '#f59e0b', emoji: '⚠️' },
    at_risk: { label: 'At Risk', color: '#ef4444', emoji: '🚨' },
};

export default function Reports() {
    const [activeTab, setActiveTab] = useState('daily');
    const [loading, setLoading] = useState(true);
    const [reportData, setReportData] = useState(null);

    // Date controls
    const [selectedDate, setSelectedDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [weekOffset, setWeekOffset] = useState(0);
    const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
    const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

    useEffect(() => {
        fetchReport();
    }, [activeTab, selectedDate, weekOffset, selectedMonth, selectedYear]);

    const fetchReport = async () => {
        setLoading(true);
        try {
            let response;
            switch (activeTab) {
                case 'daily':
                    response = await reportAPI.getDaily(selectedDate);
                    break;
                case 'weekly':
                    response = await reportAPI.getWeekly(weekOffset);
                    break;
                case 'monthly':
                    response = await reportAPI.getMonthly(selectedMonth, selectedYear);
                    break;
            }
            setReportData(response.data.data);
        } catch (error) {
            toast.error('Failed to load report');
        } finally {
            setLoading(false);
        }
    };

    const handleExport = async (type) => {
        try {
            let response;
            const params = { type: activeTab };

            if (activeTab === 'monthly') {
                params.month = selectedMonth;
                params.year = selectedYear;
            }

            if (type === 'csv') {
                response = await reportAPI.exportCsv(params);
                const blob = new Blob([response.data], { type: 'text/csv' });
                downloadBlob(blob, `report_${activeTab}.csv`);
            } else {
                response = await reportAPI.exportPdf(params);
                const blob = new Blob([response.data], { type: 'application/pdf' });
                downloadBlob(blob, `report_${activeTab}.pdf`);
            }

            toast.success(`${type.toUpperCase()} exported successfully`);
        } catch (error) {
            toast.error('Export failed');
        }
    };

    const downloadBlob = (blob, filename) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        a.remove();
    };

    return (
        <div className="space-y-6 animate-fade-in">
            {/* Header with Tabs */}
            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
                <div className="flex gap-2 bg-dark-800 p-1 rounded-xl">
                    {TABS.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${activeTab === tab.id
                                        ? 'bg-primary-500 text-white'
                                        : 'text-dark-400 hover:text-white'
                                    }`}
                            >
                                <Icon className="w-4 h-4" />
                                {tab.label}
                            </button>
                        );
                    })}
                </div>

                {/* Export Buttons */}
                <div className="flex gap-2">
                    <button
                        onClick={() => handleExport('csv')}
                        className="btn btn-secondary text-sm"
                    >
                        <Download className="w-4 h-4" />
                        CSV
                    </button>
                    <button
                        onClick={() => handleExport('pdf')}
                        className="btn btn-secondary text-sm"
                    >
                        <Download className="w-4 h-4" />
                        PDF
                    </button>
                </div>
            </div>

            {/* Date Controls */}
            <div className="card p-4">
                {activeTab === 'daily' && (
                    <div className="flex items-center gap-4">
                        <Calendar className="w-5 h-5 text-primary-400" />
                        <span className="text-dark-400">Select Date:</span>
                        <input
                            type="date"
                            value={selectedDate}
                            onChange={(e) => setSelectedDate(e.target.value)}
                            max={format(new Date(), 'yyyy-MM-dd')}
                            className="input w-auto"
                        />
                    </div>
                )}

                {activeTab === 'weekly' && (
                    <div className="flex items-center gap-4">
                        <button
                            onClick={() => setWeekOffset(prev => prev + 1)}
                            className="p-2 rounded-lg hover:bg-dark-700"
                        >
                            <ChevronLeft className="w-5 h-5 text-dark-400" />
                        </button>
                        <span className="text-white font-medium">
                            {weekOffset === 0 ? 'This Week' : `${weekOffset} week${weekOffset > 1 ? 's' : ''} ago`}
                        </span>
                        <button
                            onClick={() => setWeekOffset(prev => Math.max(0, prev - 1))}
                            disabled={weekOffset === 0}
                            className="p-2 rounded-lg hover:bg-dark-700 disabled:opacity-50"
                        >
                            <ChevronRight className="w-5 h-5 text-dark-400" />
                        </button>
                    </div>
                )}

                {activeTab === 'monthly' && (
                    <div className="flex items-center gap-4">
                        <Calendar className="w-5 h-5 text-primary-400" />
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(parseInt(e.target.value))}
                            className="input w-auto"
                        >
                            {Array.from({ length: 12 }, (_, i) => (
                                <option key={i + 1} value={i + 1}>
                                    {new Date(2000, i).toLocaleString('default', { month: 'long' })}
                                </option>
                            ))}
                        </select>
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(parseInt(e.target.value))}
                            className="input w-auto"
                        >
                            {Array.from({ length: 5 }, (_, i) => (
                                <option key={i} value={new Date().getFullYear() - i}>
                                    {new Date().getFullYear() - i}
                                </option>
                            ))}
                        </select>
                    </div>
                )}
            </div>

            {/* Report Content */}
            {loading ? (
                <div className="card flex items-center justify-center h-96">
                    <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
                </div>
            ) : !reportData ? (
                <div className="card text-center py-16">
                    <FileText className="w-16 h-16 mx-auto text-dark-500 mb-4" />
                    <p className="text-dark-400">No data available for this period</p>
                </div>
            ) : (
                <div className="space-y-6">
                    {/* Summary Card */}
                    <div className="card">
                        <h3 className="text-lg font-semibold text-white mb-6">Summary</h3>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            {activeTab === 'daily' && reportData.summary && (
                                <>
                                    <SummaryBox label="Evaluated" value={reportData.summary.totalEvaluated} icon={Users} />
                                    <SummaryBox label="Average Score" value={`${reportData.summary.averageScore}/100`} icon={BarChart3} />
                                    <SummaryBox label="Highest" value={reportData.summary.highestScore} icon={Trophy} color="emerald" />
                                    <SummaryBox label="Lowest" value={reportData.summary.lowestScore} icon={AlertTriangle} color="amber" />
                                </>
                            )}
                            {(activeTab === 'weekly' || activeTab === 'monthly') && reportData.summary && (
                                <>
                                    <SummaryBox label="Employees Rated" value={reportData.summary.totalEmployeesRated} icon={Users} />
                                    <SummaryBox label="Total Evaluations" value={reportData.summary.totalEvaluations} icon={FileText} />
                                    <SummaryBox label="Team Average" value={`${reportData.summary.teamAverage}/100`} icon={BarChart3} />
                                    {activeTab === 'monthly' && (
                                        <SummaryBox
                                            label="Elite Performers"
                                            value={reportData.summary.bandDistribution?.elite || 0}
                                            icon={Trophy}
                                            color="emerald"
                                        />
                                    )}
                                </>
                            )}
                        </div>

                        {/* Band Distribution */}
                        {activeTab === 'monthly' && reportData.summary?.bandDistribution && (
                            <div className="grid grid-cols-4 gap-4 mt-6">
                                {Object.entries(reportData.summary.bandDistribution).map(([band, count]) => (
                                    <div
                                        key={band}
                                        className="p-3 rounded-xl text-center"
                                        style={{ backgroundColor: `${BAND_CONFIG[band]?.color}15` }}
                                    >
                                        <p className="text-2xl font-bold" style={{ color: BAND_CONFIG[band]?.color }}>
                                            {count}
                                        </p>
                                        <p className="text-xs text-dark-400">{BAND_CONFIG[band]?.label}</p>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    {/* Plain English Summary */}
                    {reportData.plainSummary && (
                        <div className="card bg-gradient-to-br from-primary-500/10 to-purple-500/10 border-primary-500/20">
                            <h3 className="text-lg font-semibold text-white mb-4">📝 Summary</h3>
                            <div className="text-dark-300 whitespace-pre-wrap leading-relaxed">
                                {reportData.plainSummary}
                            </div>
                        </div>
                    )}

                    {/* Employee Performances */}
                    {(reportData.performances || reportData.employeePerformances) && (
                        <div className="card">
                            <h3 className="text-lg font-semibold text-white mb-6">
                                {activeTab === 'daily' ? 'Individual Performances' : 'Employee Rankings'}
                            </h3>

                            <div className="space-y-4">
                                {(reportData.performances || reportData.employeePerformances)?.map((perf, index) => (
                                    <div
                                        key={perf.employee?.id || index}
                                        className="flex items-center gap-4 p-4 rounded-xl bg-dark-800/50"
                                    >
                                        {/* Rank */}
                                        <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold ${index === 0 ? 'bg-yellow-500/20 text-yellow-400' :
                                                index === 1 ? 'bg-gray-400/20 text-gray-300' :
                                                    index === 2 ? 'bg-amber-600/20 text-amber-500' :
                                                        'bg-dark-700 text-dark-400'
                                            }`}>
                                            {index + 1}
                                        </div>

                                        {/* Info */}
                                        <div className="flex-1">
                                            <p className="font-medium text-white">
                                                {perf.employee?.name || 'Unknown'}
                                            </p>
                                            <p className="text-sm text-dark-400">
                                                {perf.employee?.role}
                                            </p>
                                        </div>

                                        {/* Score */}
                                        <div className="text-center">
                                            <p className="text-2xl font-bold text-white">
                                                {perf.score || perf.avgScore || perf.monthlyScore || 0}
                                            </p>
                                            <p className="text-xs text-dark-400">Score</p>
                                        </div>

                                        {/* Band */}
                                        <span
                                            className="badge"
                                            style={{
                                                backgroundColor: `${BAND_CONFIG[perf.band || perf.performanceBand]?.color}20`,
                                                color: BAND_CONFIG[perf.band || perf.performanceBand]?.color
                                            }}
                                        >
                                            {BAND_CONFIG[perf.band || perf.performanceBand]?.emoji}{' '}
                                            {BAND_CONFIG[perf.band || perf.performanceBand]?.label}
                                        </span>

                                        {/* Trend for weekly/monthly */}
                                        {perf.trend && (
                                            <div className={`flex items-center gap-1 ${perf.trend === 'improving' ? 'text-emerald-400' :
                                                    perf.trend === 'declining' ? 'text-red-400' :
                                                        'text-dark-400'
                                                }`}>
                                                {perf.trend === 'improving' ? <TrendingUp className="w-4 h-4" /> :
                                                    perf.trend === 'declining' ? <TrendingDown className="w-4 h-4" /> :
                                                        null}
                                                <span className="text-sm capitalize">{perf.trend}</span>
                                            </div>
                                        )}
                                    </div>
                                ))}

                                {(reportData.performances || reportData.employeePerformances)?.length === 0 && (
                                    <p className="text-center text-dark-400 py-8">
                                        No evaluations found for this period
                                    </p>
                                )}
                            </div>
                        </div>
                    )}

                    {/* Unevaluated Employees (Daily) */}
                    {activeTab === 'daily' && reportData.unevaluatedEmployees?.length > 0 && (
                        <div className="card border-amber-500/20">
                            <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                                <AlertTriangle className="w-5 h-5 text-amber-400" />
                                Not Evaluated Today ({reportData.unevaluatedEmployees.length})
                            </h3>
                            <div className="flex flex-wrap gap-2">
                                {reportData.unevaluatedEmployees.map((emp) => (
                                    <span key={emp._id} className="badge bg-dark-700 text-dark-300">
                                        {emp.name} - {emp.role}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

function SummaryBox({ label, value, icon: Icon, color = 'primary' }) {
    const colors = {
        primary: 'from-primary-500/20 to-primary-600/20 text-primary-400',
        emerald: 'from-emerald-500/20 to-emerald-600/20 text-emerald-400',
        amber: 'from-amber-500/20 to-amber-600/20 text-amber-400',
    };

    return (
        <div className={`p-4 rounded-xl bg-gradient-to-br ${colors[color]}`}>
            <div className="flex items-center justify-between mb-2">
                <Icon className="w-5 h-5 opacity-70" />
            </div>
            <p className="text-2xl font-bold text-white">{value}</p>
            <p className="text-sm opacity-70">{label}</p>
        </div>
    );
}
