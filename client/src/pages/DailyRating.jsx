import { useState, useEffect } from 'react';
import { employeeAPI, evaluationAPI } from '../services/api';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import {
    Calendar,
    User,
    ChevronRight,
    Check,
    AlertCircle,
    Loader2,
    Star,
    Target,
    Save,
    RotateCcw,
    CheckCircle,
    Info
} from 'lucide-react';

const CATEGORY_COLORS = {
    delivery: '#10b981',
    quality: '#8b5cf6',
    efficiency: '#f59e0b',
    stability: '#3b82f6',
    impact: '#ec4899',
};

export default function DailyRating() {
    const [step, setStep] = useState(1); // 1: Select Employee, 2: Rate KPIs, 3: Review
    const [employees, setEmployees] = useState([]);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [kpisToRate, setKpisToRate] = useState([]);
    const [groupedKpis, setGroupedKpis] = useState([]);
    const [ratings, setRatings] = useState({});
    const [notes, setNotes] = useState({});
    const [overallNotes, setOverallNotes] = useState('');
    const [evaluationDate, setEvaluationDate] = useState(format(new Date(), 'yyyy-MM-dd'));
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    const [evaluationType, setEvaluationType] = useState('daily');

    useEffect(() => {
        fetchEmployees();
    }, []);

    const fetchEmployees = async () => {
        try {
            const response = await employeeAPI.getAll({ status: 'active' });
            setEmployees(response.data.data);
        } catch (error) {
            toast.error('Failed to load employees');
        } finally {
            setLoading(false);
        }
    };

    const selectEmployee = async (employee) => {
        setSelectedEmployee(employee);
        setLoading(true);

        try {
            const response = await evaluationAPI.getEmployeeKpis(employee._id, evaluationType);
            setKpisToRate(response.data.data.kpis);
            setGroupedKpis(response.data.data.grouped);

            // Initialize ratings
            const initialRatings = {};
            response.data.data.kpis.forEach(kpi => {
                initialRatings[kpi._id] = '';
            });
            setRatings(initialRatings);
            setNotes({});
            setOverallNotes('');
            setStep(2);
        } catch (error) {
            toast.error('Failed to load KPIs for this employee');
        } finally {
            setLoading(false);
        }
    };

    const updateRating = (kpiId, value) => {
        setRatings(prev => ({ ...prev, [kpiId]: value }));
    };

    const updateNote = (kpiId, value) => {
        setNotes(prev => ({ ...prev, [kpiId]: value }));
    };

    const goToReview = () => {
        // Check if all KPIs are rated
        const unrated = kpisToRate.filter(kpi => ratings[kpi._id] === '' || ratings[kpi._id] === undefined);
        if (unrated.length > 0) {
            toast.error(`Please rate all KPIs. ${unrated.length} remaining.`);
            return;
        }
        setStep(3);
    };

    const submitEvaluation = async () => {
        setSubmitting(true);

        try {
            const kpiRatings = kpisToRate.map(kpi => ({
                kpiId: kpi._id,
                actualValue: parseFloat(ratings[kpi._id]),
                notes: notes[kpi._id] || ''
            }));

            await evaluationAPI.create({
                employeeId: selectedEmployee._id,
                evaluationDate,
                kpiRatings,
                overallNotes,
                evaluationType
            });

            toast.success('Evaluation submitted successfully!');

            // Reset and go back to step 1
            setStep(1);
            setSelectedEmployee(null);
            setKpisToRate([]);
            setRatings({});
            setNotes({});
            setOverallNotes('');
        } catch (error) {
            if (error.response?.data?.existingId) {
                toast.error(`An evaluation already exists for this ${evaluationType === 'daily' ? 'date' : 'period'}.`);
            } else {
                toast.error(error.response?.data?.message || 'Failed to submit evaluation');
            }
        } finally {
            setSubmitting(false);
        }
    };

    const resetForm = () => {
        setStep(1);
        setSelectedEmployee(null);
        setKpisToRate([]);
        setRatings({});
        setNotes({});
        setOverallNotes('');
    };

    const filteredEmployees = employees.filter(emp =>
        emp.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        emp.role.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Calculate preview score
    const calculatePreviewScore = () => {
        let totalScore = 0;
        let count = 0;

        kpisToRate.forEach(kpi => {
            const value = parseFloat(ratings[kpi._id]);
            if (!isNaN(value)) {
                // Simple score calculation for preview
                let score;
                if (kpi.measurementType === 'percentage') {
                    score = (value / kpi.target.value) * 100;
                } else if (kpi.measurementType === 'rating') {
                    score = (value / 5) * 100;
                } else if (kpi.measurementType === 'boolean') {
                    score = value ? 100 : 0;
                } else {
                    score = kpi.target.operator === 'lte'
                        ? (value <= kpi.target.value ? 100 : 50)
                        : (value >= kpi.target.value ? 100 : (value / kpi.target.value) * 100);
                }
                totalScore += Math.min(100, Math.max(0, score));
                count++;
            }
        });

        return count > 0 ? Math.round(totalScore / count) : 0;
    };

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
            {/* Progress Steps */}
            <div className="flex items-center justify-center gap-4 mb-8">
                {[
                    { num: 1, label: 'Select Employee' },
                    { num: 2, label: 'Rate KPIs' },
                    { num: 3, label: 'Review & Submit' }
                ].map((s, i) => (
                    <div key={s.num} className="flex items-center">
                        <div className={`flex items-center gap-2 ${step >= s.num ? 'text-white' : 'text-dark-500'}`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold ${step > s.num ? 'bg-emerald-500' :
                                step === s.num ? 'bg-primary-500' :
                                    'bg-dark-700'
                                }`}>
                                {step > s.num ? <Check className="w-4 h-4" /> : s.num}
                            </div>
                            <span className="hidden md:inline text-sm font-medium">{s.label}</span>
                        </div>
                        {i < 2 && (
                            <ChevronRight className={`w-5 h-5 mx-2 ${step > s.num ? 'text-emerald-500' : 'text-dark-600'}`} />
                        )}
                    </div>
                ))}
            </div>

            {/* Date & Type Selector */}
            <div className="card p-4">
                <div className="flex flex-wrap items-center gap-6">
                    <div className="flex items-center gap-4">
                        <Calendar className="w-5 h-5 text-primary-400" />
                        <span className="text-dark-400">Date:</span>
                        <input
                            type="date"
                            value={evaluationDate}
                            onChange={(e) => setEvaluationDate(e.target.value)}
                            max={format(new Date(), 'yyyy-MM-dd')}
                            className="input w-auto"
                            disabled={step > 1}
                        />
                    </div>

                    <div className="flex items-center gap-4">
                        <Target className="w-5 h-5 text-primary-400" />
                        <span className="text-dark-400">Type:</span>
                        <select
                            value={evaluationType}
                            onChange={(e) => setEvaluationType(e.target.value)}
                            className="input w-auto"
                            disabled={step > 1}
                        >
                            <option value="daily">Daily Rating</option>
                            <option value="weekly">Weekly Rating</option>
                            <option value="monthly">Monthly Rating</option>
                        </select>
                    </div>
                </div>
            </div>

            {/* Step 1: Select Employee */}
            {step === 1 && (
                <div className="card">
                    <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                        <User className="w-6 h-6 text-primary-400" />
                        Select Employee to Rate
                    </h2>

                    {/* Search */}
                    <div className="mb-6">
                        <input
                            type="text"
                            placeholder="Search employees..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="input"
                        />
                    </div>

                    {loading ? (
                        <div className="flex items-center justify-center h-48">
                            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {filteredEmployees.map((employee) => (
                                <button
                                    key={employee._id}
                                    onClick={() => selectEmployee(employee)}
                                    className="flex items-center gap-4 p-4 rounded-xl bg-dark-800/50 hover:bg-dark-700/50 border border-dark-700 hover:border-primary-500/50 transition-all text-left"
                                >
                                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-white font-bold text-lg">
                                        {employee.name.charAt(0)}
                                    </div>
                                    <div className="flex-1">
                                        <p className="font-medium text-white">{employee.name}</p>
                                        <p className="text-sm text-dark-400">{employee.role}</p>
                                        <p className="text-xs text-dark-500 mt-1">
                                            {employee.assignedKpis?.length || 0} KPIs assigned
                                        </p>
                                    </div>
                                    <ChevronRight className="w-5 h-5 text-dark-500" />
                                </button>
                            ))}
                        </div>
                    )}

                    {!loading && filteredEmployees.length === 0 && (
                        <div className="text-center py-12 text-dark-400">
                            <User className="w-12 h-12 mx-auto mb-4 opacity-50" />
                            <p>No employees found</p>
                        </div>
                    )}
                </div>
            )}

            {/* Step 2: Rate KPIs */}
            {step === 2 && selectedEmployee && (
                <div className="space-y-6">
                    {/* Employee Header */}
                    <div className="card">
                        <div className="flex items-center gap-4">
                            <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-white font-bold text-xl">
                                {selectedEmployee.name.charAt(0)}
                            </div>
                            <div className="flex-1">
                                <p className="text-xl font-bold text-white">{selectedEmployee.name}</p>
                                <p className="text-dark-400">{selectedEmployee.role}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-sm text-dark-400">Preview Score</p>
                                <p className="text-3xl font-bold text-primary-400">{calculatePreviewScore()}</p>
                            </div>
                        </div>
                    </div>

                    {/* KPI Rating Form */}
                    {loading ? (
                        <div className="card flex items-center justify-center h-48">
                            <Loader2 className="w-8 h-8 text-primary-500 animate-spin" />
                        </div>
                    ) : kpisToRate.length === 0 ? (
                        <div className="card text-center py-12">
                            <AlertCircle className="w-12 h-12 mx-auto mb-4 text-amber-400" />
                            <p className="text-dark-300">No daily KPIs assigned to this employee</p>
                            <button onClick={resetForm} className="btn btn-secondary mt-4">
                                Select Different Employee
                            </button>
                        </div>
                    ) : (
                        <div className="space-y-6">
                            {groupedKpis.map((group) => (
                                <div key={group.category} className="card">
                                    <div
                                        className="flex items-center gap-3 mb-6 pb-4 border-b border-dark-700"
                                        style={{ borderBottomColor: `${CATEGORY_COLORS[group.category]}40` }}
                                    >
                                        <div
                                            className="w-3 h-3 rounded-full"
                                            style={{ backgroundColor: CATEGORY_COLORS[group.category] }}
                                        />
                                        <h3 className="text-lg font-semibold text-white">{group.label}</h3>
                                        <span className="text-sm text-dark-400">({group.kpis.length} KPIs)</span>
                                    </div>

                                    <div className="space-y-6">
                                        {group.kpis.map((kpi) => (
                                            <div key={kpi._id} className="p-4 rounded-xl bg-dark-800/50">
                                                <div className="flex items-start justify-between mb-4">
                                                    <div>
                                                        <h4 className="font-medium text-white">{kpi.name}</h4>
                                                        <p className="text-sm text-dark-400 mt-1">{kpi.description}</p>
                                                    </div>
                                                    <div className="text-right">
                                                        <span className="text-xs text-dark-500">Target:</span>
                                                        <p className="font-semibold text-white">
                                                            {kpi.target.operator === 'gte' ? '≥' : kpi.target.operator === 'lte' ? '≤' : '='}{' '}
                                                            {kpi.target.value}{kpi.displayConfig?.unit}
                                                        </p>
                                                    </div>
                                                </div>

                                                {/* Rating Input */}
                                                <div className="space-y-3">
                                                    <label className="label">
                                                        Actual Value
                                                        {kpi.measurementType === 'rating' && (
                                                            <span className="text-dark-500 ml-2">(1-5 scale)</span>
                                                        )}
                                                    </label>

                                                    {kpi.measurementType === 'rating' ? (
                                                        <div className="flex gap-2">
                                                            {[1, 2, 3, 4, 5].map((val) => (
                                                                <button
                                                                    key={val}
                                                                    type="button"
                                                                    onClick={() => updateRating(kpi._id, val)}
                                                                    className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 transition-all ${ratings[kpi._id] === val
                                                                        ? 'bg-primary-500 text-white'
                                                                        : 'bg-dark-700 text-dark-300 hover:bg-dark-600'
                                                                        }`}
                                                                >
                                                                    <Star className={`w-4 h-4 ${ratings[kpi._id] >= val ? 'fill-current' : ''}`} />
                                                                    {val}
                                                                </button>
                                                            ))}
                                                        </div>
                                                    ) : kpi.measurementType === 'boolean' ? (
                                                        <div className="flex gap-4">
                                                            <button
                                                                type="button"
                                                                onClick={() => updateRating(kpi._id, 1)}
                                                                className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 transition-all ${ratings[kpi._id] === 1
                                                                    ? 'bg-emerald-500 text-white'
                                                                    : 'bg-dark-700 text-dark-300 hover:bg-dark-600'
                                                                    }`}
                                                            >
                                                                <CheckCircle className="w-5 h-5" />
                                                                Yes
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() => updateRating(kpi._id, 0)}
                                                                className={`flex-1 py-3 rounded-xl flex items-center justify-center gap-2 transition-all ${ratings[kpi._id] === 0
                                                                    ? 'bg-red-500 text-white'
                                                                    : 'bg-dark-700 text-dark-300 hover:bg-dark-600'
                                                                    }`}
                                                            >
                                                                <AlertCircle className="w-5 h-5" />
                                                                No
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <input
                                                            type="number"
                                                            value={ratings[kpi._id]}
                                                            onChange={(e) => updateRating(kpi._id, e.target.value)}
                                                            onWheel={(e) => e.target.blur()}
                                                            placeholder={`Enter value${kpi.displayConfig?.unit ? ` (${kpi.displayConfig.unit})` : ''}`}
                                                            className="input"
                                                            step="any"
                                                        />
                                                    )}

                                                    {/* Note */}
                                                    <input
                                                        type="text"
                                                        value={notes[kpi._id] || ''}
                                                        onChange={(e) => updateNote(kpi._id, e.target.value)}
                                                        placeholder="Add a note (optional)"
                                                        className="input text-sm"
                                                    />
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            ))}

                            {/* Overall Notes */}
                            <div className="card">
                                <h3 className="text-lg font-semibold text-white mb-4">Overall Notes</h3>
                                <textarea
                                    value={overallNotes}
                                    onChange={(e) => setOverallNotes(e.target.value)}
                                    placeholder="Add any overall notes for this evaluation..."
                                    className="input min-h-[100px]"
                                />
                            </div>

                            {/* Actions */}
                            <div className="flex justify-between">
                                <button onClick={resetForm} className="btn btn-secondary">
                                    <RotateCcw className="w-5 h-5" />
                                    Start Over
                                </button>
                                <button onClick={goToReview} className="btn btn-primary">
                                    Review & Submit
                                    <ChevronRight className="w-5 h-5" />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Step 3: Review */}
            {step === 3 && (
                <div className="space-y-6">
                    <div className="card">
                        <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                            <CheckCircle className="w-6 h-6 text-emerald-400" />
                            Review Evaluation
                        </h2>

                        {/* Summary */}
                        <div className="grid grid-cols-3 gap-4 mb-8">
                            <div className="text-center p-4 rounded-xl bg-dark-800/50">
                                <p className="text-3xl font-bold text-white">{selectedEmployee.name}</p>
                                <p className="text-sm text-dark-400">Employee</p>
                            </div>
                            <div className="text-center p-4 rounded-xl bg-dark-800/50">
                                <p className="text-3xl font-bold text-primary-400">{calculatePreviewScore()}</p>
                                <p className="text-sm text-dark-400">Estimated Score</p>
                            </div>
                            <div className="text-center p-4 rounded-xl bg-dark-800/50">
                                <p className="text-3xl font-bold text-white">{kpisToRate.length}</p>
                                <p className="text-sm text-dark-400">KPIs Rated</p>
                            </div>
                        </div>

                        {/* Ratings Summary */}
                        <div className="space-y-2 max-h-64 overflow-y-auto">
                            {kpisToRate.map((kpi) => (
                                <div key={kpi._id} className="flex items-center justify-between p-3 rounded-lg bg-dark-800/30">
                                    <span className="text-dark-300">{kpi.name}</span>
                                    <span className="font-semibold text-white">
                                        {ratings[kpi._id]}{kpi.displayConfig?.unit}
                                    </span>
                                </div>
                            ))}
                        </div>

                        {overallNotes && (
                            <div className="mt-6 p-4 rounded-xl bg-dark-800/50">
                                <p className="text-sm text-dark-400 mb-2">Overall Notes:</p>
                                <p className="text-white">{overallNotes}</p>
                            </div>
                        )}
                    </div>

                    {/* Actions */}
                    <div className="flex justify-between">
                        <button onClick={() => setStep(2)} className="btn btn-secondary">
                            Back to Editing
                        </button>
                        <button
                            onClick={submitEvaluation}
                            disabled={submitting}
                            className="btn btn-success"
                        >
                            {submitting ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    <Save className="w-5 h-5" />
                                    Submit Evaluation
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}
