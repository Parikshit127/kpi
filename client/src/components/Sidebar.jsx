import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import {
    LayoutDashboard,
    Users,
    Target,
    ClipboardCheck,
    FileBarChart,
    Settings,
    LogOut,
    X,
    TrendingUp
} from 'lucide-react';

const navItems = [
    { path: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/employees', label: 'Employees', icon: Users },
    { path: '/kpis', label: 'KPI Engine', icon: Target },
    { path: '/rate', label: 'Daily Rating', icon: ClipboardCheck },
    { path: '/reports', label: 'Reports', icon: FileBarChart },
    { path: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ isOpen, onClose }) {
    const location = useLocation();
    const { logout, admin } = useAuth();

    return (
        <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
            <div className="flex flex-col h-full">
                {/* Logo */}
                <div className="p-6 border-b border-dark-700">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center">
                                <TrendingUp className="w-6 h-6 text-white" />
                            </div>
                            <div>
                                <h1 className="text-lg font-bold text-white">KPI System</h1>
                                <p className="text-xs text-dark-400">Performance Intelligence</p>
                            </div>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-1 rounded-lg hover:bg-dark-700 md:hidden"
                        >
                            <X className="w-5 h-5 text-dark-400" />
                        </button>
                    </div>
                </div>

                {/* Navigation */}
                <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = location.pathname === item.path;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                onClick={onClose}
                                className={`sidebar-link ${isActive ? 'active' : ''}`}
                            >
                                <Icon className="w-5 h-5" />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                {/* User section */}
                <div className="p-4 border-t border-dark-700">
                    <div className="flex items-center gap-3 px-4 py-3 rounded-xl bg-dark-800/50">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                            {admin?.name?.charAt(0) || 'A'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-white truncate">
                                {admin?.name || 'Admin'}
                            </p>
                            <p className="text-xs text-dark-400 truncate">
                                {admin?.email || 'admin@kpi.system'}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={logout}
                        className="w-full mt-3 flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-dark-400 hover:text-red-400 hover:bg-red-500/10 transition-all"
                    >
                        <LogOut className="w-5 h-5" />
                        <span>Sign Out</span>
                    </button>
                </div>
            </div>
        </aside>
    );
}
