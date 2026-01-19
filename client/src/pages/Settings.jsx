import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import toast from 'react-hot-toast';
import {
    User,
    Lock,
    Mail,
    Save,
    Eye,
    EyeOff,
    Loader2,
    Shield,
    Bell,
    Palette,
    Database
} from 'lucide-react';

export default function Settings() {
    const { admin, updateProfile } = useAuth();
    const [activeSection, setActiveSection] = useState('profile');

    // Profile form
    const [profileData, setProfileData] = useState({
        name: admin?.name || '',
        email: admin?.email || ''
    });
    const [savingProfile, setSavingProfile] = useState(false);

    // Password form
    const [passwordData, setPasswordData] = useState({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
    });
    const [showPasswords, setShowPasswords] = useState({
        current: false,
        new: false,
        confirm: false
    });
    const [savingPassword, setSavingPassword] = useState(false);

    const handleProfileSubmit = async (e) => {
        e.preventDefault();
        setSavingProfile(true);

        try {
            await updateProfile(profileData);
            toast.success('Profile updated successfully');
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update profile');
        } finally {
            setSavingProfile(false);
        }
    };

    const handlePasswordSubmit = async (e) => {
        e.preventDefault();

        if (passwordData.newPassword !== passwordData.confirmPassword) {
            toast.error('Passwords do not match');
            return;
        }

        if (passwordData.newPassword.length < 8) {
            toast.error('Password must be at least 8 characters');
            return;
        }

        setSavingPassword(true);

        try {
            await api.put('/auth/password', {
                currentPassword: passwordData.currentPassword,
                newPassword: passwordData.newPassword
            });
            toast.success('Password updated successfully');
            setPasswordData({ currentPassword: '', newPassword: '', confirmPassword: '' });
        } catch (error) {
            toast.error(error.response?.data?.message || 'Failed to update password');
        } finally {
            setSavingPassword(false);
        }
    };

    const sections = [
        { id: 'profile', label: 'Profile', icon: User },
        { id: 'security', label: 'Security', icon: Shield },
        { id: 'notifications', label: 'Notifications', icon: Bell },
        { id: 'appearance', label: 'Appearance', icon: Palette },
        { id: 'data', label: 'Data & Export', icon: Database },
    ];

    return (
        <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                {/* Sidebar */}
                <div className="card p-4 md:col-span-1 h-fit">
                    <nav className="space-y-1">
                        {sections.map((section) => {
                            const Icon = section.icon;
                            return (
                                <button
                                    key={section.id}
                                    onClick={() => setActiveSection(section.id)}
                                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-left transition-colors ${activeSection === section.id
                                            ? 'bg-primary-500/20 text-primary-400'
                                            : 'text-dark-400 hover:text-white hover:bg-dark-700'
                                        }`}
                                >
                                    <Icon className="w-5 h-5" />
                                    <span className="font-medium">{section.label}</span>
                                </button>
                            );
                        })}
                    </nav>
                </div>

                {/* Content */}
                <div className="md:col-span-3">
                    {/* Profile Section */}
                    {activeSection === 'profile' && (
                        <div className="card">
                            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                <User className="w-6 h-6 text-primary-400" />
                                Profile Settings
                            </h2>

                            <form onSubmit={handleProfileSubmit} className="space-y-6">
                                <div>
                                    <label className="label">Name</label>
                                    <input
                                        type="text"
                                        value={profileData.name}
                                        onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                                        className="input"
                                        placeholder="Your name"
                                    />
                                </div>

                                <div>
                                    <label className="label">Email</label>
                                    <div className="relative">
                                        <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                                        <input
                                            type="email"
                                            value={profileData.email}
                                            onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                                            className="input pl-12"
                                            placeholder="your@email.com"
                                        />
                                    </div>
                                </div>

                                <button type="submit" disabled={savingProfile} className="btn btn-primary">
                                    {savingProfile ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Saving...
                                        </>
                                    ) : (
                                        <>
                                            <Save className="w-5 h-5" />
                                            Save Changes
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    )}

                    {/* Security Section */}
                    {activeSection === 'security' && (
                        <div className="card">
                            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                <Shield className="w-6 h-6 text-primary-400" />
                                Security Settings
                            </h2>

                            <form onSubmit={handlePasswordSubmit} className="space-y-6">
                                <div>
                                    <label className="label">Current Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                                        <input
                                            type={showPasswords.current ? 'text' : 'password'}
                                            value={passwordData.currentPassword}
                                            onChange={(e) => setPasswordData({ ...passwordData, currentPassword: e.target.value })}
                                            className="input pl-12 pr-12"
                                            placeholder="Enter current password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPasswords({ ...showPasswords, current: !showPasswords.current })}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-400 hover:text-white"
                                        >
                                            {showPasswords.current ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="label">New Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                                        <input
                                            type={showPasswords.new ? 'text' : 'password'}
                                            value={passwordData.newPassword}
                                            onChange={(e) => setPasswordData({ ...passwordData, newPassword: e.target.value })}
                                            className="input pl-12 pr-12"
                                            placeholder="Enter new password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPasswords({ ...showPasswords, new: !showPasswords.new })}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-400 hover:text-white"
                                        >
                                            {showPasswords.new ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>

                                <div>
                                    <label className="label">Confirm New Password</label>
                                    <div className="relative">
                                        <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-dark-400" />
                                        <input
                                            type={showPasswords.confirm ? 'text' : 'password'}
                                            value={passwordData.confirmPassword}
                                            onChange={(e) => setPasswordData({ ...passwordData, confirmPassword: e.target.value })}
                                            className="input pl-12 pr-12"
                                            placeholder="Confirm new password"
                                        />
                                        <button
                                            type="button"
                                            onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                                            className="absolute right-4 top-1/2 -translate-y-1/2 text-dark-400 hover:text-white"
                                        >
                                            {showPasswords.confirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                                        </button>
                                    </div>
                                </div>

                                <button type="submit" disabled={savingPassword} className="btn btn-primary">
                                    {savingPassword ? (
                                        <>
                                            <Loader2 className="w-5 h-5 animate-spin" />
                                            Updating...
                                        </>
                                    ) : (
                                        <>
                                            <Lock className="w-5 h-5" />
                                            Update Password
                                        </>
                                    )}
                                </button>
                            </form>
                        </div>
                    )}

                    {/* Notifications Section */}
                    {activeSection === 'notifications' && (
                        <div className="card">
                            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                <Bell className="w-6 h-6 text-primary-400" />
                                Notification Settings
                            </h2>

                            <div className="space-y-4">
                                <NotificationToggle
                                    label="Daily Summary Email"
                                    description="Receive a daily summary of team performance"
                                    defaultChecked={true}
                                />
                                <NotificationToggle
                                    label="At-Risk Alerts"
                                    description="Get notified when employees fall into at-risk category"
                                    defaultChecked={true}
                                />
                                <NotificationToggle
                                    label="Weekly Reports"
                                    description="Receive weekly performance reports"
                                    defaultChecked={false}
                                />
                                <NotificationToggle
                                    label="Monthly Digests"
                                    description="Get monthly performance digests"
                                    defaultChecked={true}
                                />
                            </div>

                            <p className="text-sm text-dark-400 mt-6">
                                Note: Email notifications will be sent to {admin?.email}
                            </p>
                        </div>
                    )}

                    {/* Appearance Section */}
                    {activeSection === 'appearance' && (
                        <div className="card">
                            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                <Palette className="w-6 h-6 text-primary-400" />
                                Appearance Settings
                            </h2>

                            <div className="space-y-6">
                                <div>
                                    <label className="label">Theme</label>
                                    <div className="grid grid-cols-3 gap-4">
                                        <ThemeOption label="Dark" active={true} color="dark" />
                                        <ThemeOption label="Light" active={false} color="light" disabled />
                                        <ThemeOption label="System" active={false} color="system" disabled />
                                    </div>
                                    <p className="text-sm text-dark-400 mt-2">
                                        Light and System themes coming soon
                                    </p>
                                </div>

                                <div>
                                    <label className="label">Accent Color</label>
                                    <div className="flex gap-3">
                                        {['#0ea5e9', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899'].map((color) => (
                                            <button
                                                key={color}
                                                className={`w-10 h-10 rounded-full border-2 transition-all ${color === '#0ea5e9' ? 'border-white scale-110' : 'border-transparent'
                                                    }`}
                                                style={{ backgroundColor: color }}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Data Section */}
                    {activeSection === 'data' && (
                        <div className="card">
                            <h2 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
                                <Database className="w-6 h-6 text-primary-400" />
                                Data & Export
                            </h2>

                            <div className="space-y-6">
                                <div className="p-4 rounded-xl bg-dark-800/50 border border-dark-700">
                                    <h3 className="font-medium text-white mb-2">Export All Data</h3>
                                    <p className="text-sm text-dark-400 mb-4">
                                        Download all your data including employees, KPIs, and evaluations.
                                    </p>
                                    <button className="btn btn-secondary">
                                        <Database className="w-5 h-5" />
                                        Export Complete Backup (CSV)
                                    </button>
                                </div>

                                <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/20">
                                    <h3 className="font-medium text-red-400 mb-2">Danger Zone</h3>
                                    <p className="text-sm text-dark-400 mb-4">
                                        These actions are irreversible. Please be careful.
                                    </p>
                                    <div className="flex gap-3">
                                        <button className="btn bg-red-500/20 text-red-400 hover:bg-red-500/30">
                                            Clear All Evaluations
                                        </button>
                                        <button className="btn bg-red-500/20 text-red-400 hover:bg-red-500/30">
                                            Reset System
                                        </button>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

function NotificationToggle({ label, description, defaultChecked }) {
    const [checked, setChecked] = useState(defaultChecked);

    return (
        <div className="flex items-center justify-between p-4 rounded-xl bg-dark-800/50">
            <div>
                <p className="font-medium text-white">{label}</p>
                <p className="text-sm text-dark-400">{description}</p>
            </div>
            <button
                onClick={() => setChecked(!checked)}
                className={`relative w-12 h-6 rounded-full transition-colors ${checked ? 'bg-primary-500' : 'bg-dark-600'
                    }`}
            >
                <div
                    className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${checked ? 'left-7' : 'left-1'
                        }`}
                />
            </button>
        </div>
    );
}

function ThemeOption({ label, active, color, disabled }) {
    const colors = {
        dark: 'bg-dark-900 border-dark-600',
        light: 'bg-white border-gray-300',
        system: 'bg-gradient-to-r from-dark-900 to-white border-gray-500',
    };

    return (
        <button
            disabled={disabled}
            className={`p-4 rounded-xl border-2 transition-all ${active ? 'border-primary-500' : 'border-dark-700'
                } ${disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-primary-500/50'}`}
        >
            <div className={`w-full h-16 rounded-lg mb-2 ${colors[color]}`} />
            <p className={`text-sm font-medium ${active ? 'text-primary-400' : 'text-dark-400'}`}>
                {label}
            </p>
        </button>
    );
}
