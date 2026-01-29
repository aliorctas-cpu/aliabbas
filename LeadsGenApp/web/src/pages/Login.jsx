import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { AlertCircle, Lock, Mail } from 'lucide-react';

const Login = () => {
    const { login } = useAuth();
    const [formData, setFormData] = useState({ email: '', password: '' });
    const [error, setError] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError(null);
        setLoading(true);

        const res = await login(formData.email, formData.password);
        if (!res.success) {
            setError(res.error);
            setLoading(false);
        }
        // Success redirect handled in AuthContext
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
                <div className="text-center mb-8">
                    <h1 className="text-3xl font-bold text-brand-dark mb-2">LeadForge</h1>
                    <p className="text-slate-500">Sign in to your control panel</p>
                </div>

                {error && (
                    <div className="mb-4 p-3 bg-red-50 text-red-700 rounded-lg flex items-center gap-2 text-sm">
                        <AlertCircle size={16} />
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                        <div className="relative">
                            <Mail className="absolute left-3 top-2.5 text-slate-400" size={20} />
                            <input
                                type="email"
                                required
                                value={formData.email}
                                onChange={e => setFormData({ ...formData, email: e.target.value })}
                                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-blue outline-none"
                                placeholder="name@company.com"
                            />
                        </div>
                    </div>

                    <div>
                        <div className="flex justify-between items-center mb-1">
                            <label className="block text-sm font-medium text-slate-700">Password</label>
                            <Link to="/reset-password" class="text-xs text-brand-blue hover:underline">Forgot Password?</Link>
                        </div>
                        <div className="relative">
                            <Lock className="absolute left-3 top-2.5 text-slate-400" size={20} />
                            <input
                                type="password"
                                required
                                value={formData.password}
                                onChange={e => setFormData({ ...formData, password: e.target.value })}
                                className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-blue outline-none"
                                placeholder="••••••••"
                            />
                        </div>
                    </div>

                    <div className="flex items-center">
                        <input id="remember" type="checkbox" className="h-4 w-4 text-brand-blue border-slate-300 rounded focus:ring-brand-blue" />
                        <label htmlFor="remember" className="ml-2 block text-sm text-slate-600">Remember me</label>
                    </div>

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-2 px-4 bg-brand-blue text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-75"
                    >
                        {loading ? 'Signing in...' : 'Sign In'}
                    </button>

                    <div className="mt-4 text-center text-sm text-slate-600">
                        Don't have an account? <Link to="/register" className="text-brand-blue font-semibold hover:underline">Create Account</Link>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default Login;
