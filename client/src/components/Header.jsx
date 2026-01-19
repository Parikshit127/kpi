import { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Bell, Search, Calendar } from 'lucide-react';
import { format } from 'date-fns';

const pageTitles = {
    '/dashboard': 'Dashboard',
    '/employees': 'Employees',
    '/kpis': 'KPI Engine',
    '/rate': 'Daily Rating',
    '/reports': 'Reports',
    '/settings': 'Settings',
};

export default function Header() {
    const location = useLocation();
    const [currentTime, setCurrentTime] = useState(new Date());

    useEffect(() => {
        const timer = setInterval(() => setCurrentTime(new Date()), 60000);
        return () => clearInterval(timer);
    }, []);

    const getPageTitle = () => {
        const basePath = '/' + location.pathname.split('/')[1];
        return pageTitles[basePath] || 'Dashboard';
    };

    return (
        <header className="sticky top-0 z-20 glass border-b border-dark-700">
            <div className="px-4 md:px-8 py-4">
                <div className="flex items-center justify-between">
                    {/* Page title */}
                    <div className="ml-12 md:ml-0">
                        <h1 className="text-xl md:text-2xl font-bold text-white">
                            {getPageTitle()}
                        </h1>
                        <p className="text-sm text-dark-400 flex items-center gap-2 mt-1">
                            <Calendar className="w-4 h-4" />
                            {format(currentTime, 'EEEE, MMMM d, yyyy')}
                        </p>
                    </div>

                    {/* Right section */}
                    <div className="flex items-center gap-4">
                        {/* Search */}
                        <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-xl bg-dark-800 border border-dark-700">
                            <Search className="w-5 h-5 text-dark-400" />
                            <input
                                type="text"
                                placeholder="Search..."
                                className="bg-transparent border-none outline-none text-white placeholder-dark-400 w-40 lg:w-60"
                            />
                        </div>

                        {/* Notifications */}
                        <button className="relative p-2 rounded-xl hover:bg-dark-700 transition-colors">
                            <Bell className="w-6 h-6 text-dark-400" />
                            <span className="absolute top-1 right-1 w-2 h-2 bg-primary-500 rounded-full"></span>
                        </button>

                        {/* Time */}
                        <div className="hidden lg:block text-right">
                            <p className="text-sm font-medium text-white">
                                {format(currentTime, 'h:mm a')}
                            </p>
                            <p className="text-xs text-dark-400">Local Time</p>
                        </div>
                    </div>
                </div>
            </div>
        </header>
    );
}
