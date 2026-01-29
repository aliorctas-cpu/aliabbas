import React from 'react';
import { useAuth } from '../context/AuthContext';
import { Bell, User, LogOut, Settings } from 'lucide-react';
import { Link } from 'react-router-dom';

const Topbar = ({ title }) => {
    const { user, logout } = useAuth();
    return (
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-10">
            <div className="flex items-center gap-4">
                <h2 className="text-xl font-bold text-brand-dark">{title}</h2>
                <span className="h-6 w-px bg-slate-300 mx-2"></span>
                <p className="text-sm text-slate-500 italic">“All your lead generation tools. One control panel.”</p>
            </div>

            <div className="flex items-center gap-4">
                <p className="text-sm font-medium text-slate-600 hidden md:block">
                    Welcome, <span className="text-brand-dark">{user?.name || 'User'}</span>!
                </p>
                <button className="p-2 text-slate-500 hover:text-brand-blue transition-colors">
                    <span className="sr-only">Notifications</span>
                    <Bell size={20} />
                </button>
            </div>
        </header>
    );
};

export default Topbar;
