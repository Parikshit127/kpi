import { createContext, useContext, useState, useEffect } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [isAuthenticated, setIsAuthenticated] = useState(false);

    useEffect(() => {
        checkAuth();
    }, []);

    const checkAuth = async () => {
        const token = localStorage.getItem('kpi_token');
        if (!token) {
            setLoading(false);
            return;
        }

        try {
            const response = await api.get('/auth/verify');
            if (response.data.success) {
                // Backend now returns user object (unified) or admin/user
                const userData = response.data.data.user || response.data.data.admin;
                setUser(userData);
                setIsAuthenticated(true);
            }
        } catch (error) {
            localStorage.removeItem('kpi_token');
            setIsAuthenticated(false);
        } finally {
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        const response = await api.post('/auth/login', { email, password });
        if (response.data.success) {
            localStorage.setItem('kpi_token', response.data.data.token);
            const userData = response.data.data.user || response.data.data.admin;
            setUser(userData);
            setIsAuthenticated(true);
            return response.data;
        }
        throw new Error(response.data.message);
    };

    const register = async (name, email, password) => {
        const response = await api.post('/auth/register', { name, email, password });
        if (response.data.success) {
            localStorage.setItem('kpi_token', response.data.data.token);
            setUser(response.data.data.user);
            setIsAuthenticated(true);
            return response.data;
        }
        throw new Error(response.data.message);
    };

    const logout = () => {
        localStorage.removeItem('kpi_token');
        setUser(null);
        setIsAuthenticated(false);
    };

    const updateProfile = async (data) => {
        const response = await api.put('/auth/profile', data);
        if (response.data.success) {
            setUser({ ...user, ...response.data.data });
        }
        return response.data;
    };

    const value = {
        user,
        admin: user, // Alias for backward compatibility if components use 'admin'
        loading,
        isAuthenticated,
        login,
        register,
        logout,
        updateProfile,
        checkAuth
    };

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}

export default AuthContext;
