import axios from 'axios';

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || '/api',
    headers: {
        'Content-Type': 'application/json'
    }
});

// Request interceptor - add auth token
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem('kpi_token');
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

// Response interceptor - handle errors
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('kpi_token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

export default api;

// API helper functions
export const authAPI = {
    login: (email, password) => api.post('/auth/login', { email, password }),
    getMe: () => api.get('/auth/me'),
    verify: () => api.get('/auth/verify'),
    updatePassword: (data) => api.put('/auth/password', data),
    updateProfile: (data) => api.put('/auth/profile', data)
};

export const employeeAPI = {
    getAll: (params) => api.get('/employees', { params }),
    getOne: (id) => api.get(`/employees/${id}`),
    create: (data) => api.post('/employees', data),
    update: (id, data) => api.put(`/employees/${id}`, data),
    delete: (id) => api.delete(`/employees/${id}`),
    updateStatus: (id, status) => api.patch(`/employees/${id}/status`, { status }),
    assignKpis: (id, kpiIds) => api.put(`/employees/${id}/kpis`, { kpiIds }),
    getPerformance: (id, period) => api.get(`/employees/${id}/performance`, { params: { period } })
};

export const kpiAPI = {
    getAll: (params) => api.get('/kpis', { params }),
    getOne: (id) => api.get(`/kpis/${id}`),
    create: (data) => api.post('/kpis', data),
    update: (id, data) => api.put(`/kpis/${id}`, data),
    delete: (id) => api.delete(`/kpis/${id}`),
    toggle: (id) => api.patch(`/kpis/${id}/toggle`),
    getCategories: () => api.get('/kpis/categories'),
    bulkAssign: (id, employeeIds) => api.post(`/kpis/${id}/assign`, { employeeIds })
};

export const evaluationAPI = {
    getAll: (params) => api.get('/evaluations', { params }),
    getOne: (id) => api.get(`/evaluations/${id}`),
    create: (data) => api.post('/evaluations', data),
    update: (id, data) => api.put(`/evaluations/${id}`, data),
    delete: (id) => api.delete(`/evaluations/${id}`),
    getEmployeeKpis: (employeeId, frequency) =>
        api.get(`/evaluations/employee/${employeeId}/kpis`, { params: { frequency } }),
    getAggregated: (employeeId, type) =>
        api.get(`/evaluations/aggregate/${employeeId}`, { params: { type } })
};

export const dashboardAPI = {
    getMain: () => api.get('/dashboard'),
    getLeaderboard: (period) => api.get('/dashboard/leaderboard', { params: { period } }),
    getKpiAnalytics: (period) => api.get('/dashboard/kpi-analytics', { params: { period } })
};

export const reportAPI = {
    getDaily: (date) => api.get('/reports/daily', { params: { date } }),
    getWeekly: (weekOffset) => api.get('/reports/weekly', { params: { weekOffset } }),
    getMonthly: (month, year) => api.get('/reports/monthly', { params: { month, year } }),
    exportCsv: (params) => api.get('/reports/export/csv', { params, responseType: 'blob' }),
    exportPdf: (params) => api.get('/reports/export/pdf', { params, responseType: 'blob' })
};
