import React from 'react';
import { LayoutDashboard, Users, FileText, UserCircle, Settings, LogOut } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Sidebar = () => {
    const { user, logout } = useAuth();

    const navItems = [
        { path: '/dashboard', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
        { path: '/tools', label: 'Tools', icon: <Users size={20} /> },
        { path: '/leads', label: 'Leads', icon: <FileText size={20} /> },
        { path: '/logs', label: 'Logs', icon: <FileText size={20} /> },
    ];

    if (user?.role === 'admin') {
        navItems.push({ path: '/admin/users', label: 'User Management', icon: <Settings size={20} /> });
    }

    navItems.push({ path: '/profile', label: 'Profile', icon: <UserCircle size={20} /> });

    return (
        <>
            {/* Trigger Zone: Invisible strip at the left edge to detect mouse hover */}
            <div className="fixed top-0 left-0 h-screen w-5 z-[60] bg-transparent peer" />

            {/* Sidebar: Hidden by default (-translate-x-full), slides in on peer hover (trigger) or self hover */}
            <aside className="w-64 h-screen bg-brand-dark text-white fixed left-0 top-0 flex flex-col transition-transform duration-300 ease-in-out z-[50] shadow-2xl -translate-x-full peer-hover:translate-x-0 hover:translate-x-0">
                <div className="p-6 border-b border-brand-slate">
                    <h1 className="text-2xl font-bold text-brand-blue tracking-wider">LeadForge</h1>
                    <p className="text-xs text-brand-slate mt-1">Control Panel</p>
                </div>

                <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                    {navItems.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            className={({ isActive }) =>
                                `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors duration-200 
                            ${isActive ? 'bg-brand-blue text-white shadow-lg' : 'text-slate-400 hover:bg-white/10 hover:text-white'}`
                            }
                        >
                            {item.icon}
                            <span className="font-medium">{item.label}</span>
                        </NavLink>
                    ))}
                </nav>

                <div className="p-4 border-t border-brand-slate mt-auto">
                    <div className="flex items-center gap-3 px-4 py-2 mb-2">
                        <div className="w-8 h-8 rounded-full bg-brand-blue flex items-center justify-center text-xs font-bold text-white uppercase">
                            {user?.name?.charAt(0) || 'U'}
                        </div>
                        <div className="overflow-hidden">
                            <p className="text-sm font-semibold truncate">{user?.name || 'Guest'}</p>
                            <p className="text-xs text-slate-400 truncate">{user?.email || 'Please login'}</p>
                        </div>
                    </div>
                    <button
                        onClick={logout}
                        className="w-full flex items-center gap-2 px-4 py-2 text-sm text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                    >
                        <LogOut size={16} />
                        Sign Out
                    </button>
                </div>
            </aside>
        </>
    );
};

export default Sidebar;
