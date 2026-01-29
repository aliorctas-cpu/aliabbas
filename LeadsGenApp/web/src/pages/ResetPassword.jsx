import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle, Lock } from 'lucide-react';

const ResetPassword = () => {
    const [step, setStep] = useState(1); // 1: Email, 2: New Password
    const [email, setEmail] = useState('');
    const [passwords, setPasswords] = useState({ new: '', confirm: '' });
    const [submitted, setSubmitted] = useState(false);

    const handleEmailSubmit = (e) => {
        e.preventDefault();
        // Simulate API call to send reset link
        setTimeout(() => setStep(2), 1000);
    };

    const handlePasswordSubmit = (e) => {
        e.preventDefault();
        if (passwords.new !== passwords.confirm) {
            alert("Passwords do not match");
            return;
        }
        // Simulate API call to update password
        setTimeout(() => setSubmitted(true), 1000);
    };

    return (
        <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
            <div className="max-w-md w-full bg-white rounded-xl shadow-lg p-8">
                <Link to="/login" className="flex items-center gap-2 text-sm text-slate-500 hover:text-brand-dark mb-6">
                    <ArrowLeft size={16} /> Back to Login
                </Link>

                <div className="text-center mb-8">
                    <h1 className="text-2xl font-bold text-brand-dark mb-2">Reset Password</h1>
                    <p className="text-slate-500">
                        {step === 1 ? "Enter your email to receive a reset link" : "Create a new password"}
                    </p>
                </div>

                {submitted ? (
                    <div className="text-center text-green-600 space-y-4">
                        <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto">
                            <CheckCircle size={24} />
                        </div>
                        <p>Password successfully reset! You can now <Link to="/login" className="font-bold underline">login</Link>.</p>
                    </div>
                ) : step === 1 ? (
                    <form onSubmit={handleEmailSubmit} className="space-y-6">
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-blue outline-none"
                            />
                        </div>
                        <button type="submit" className="w-full py-2 px-4 bg-brand-blue text-white font-semibold rounded-lg hover:bg-blue-700">
                            Send Reset Link
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handlePasswordSubmit} className="space-y-6">
                        <div className="p-3 bg-blue-50 text-blue-700 text-sm rounded-lg mb-4">
                            Link verified for <strong>{email}</strong>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">New Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-2.5 text-slate-400" size={20} />
                                <input
                                    type="password"
                                    required
                                    value={passwords.new}
                                    onChange={e => setPasswords({ ...passwords, new: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-blue outline-none"
                                />
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-slate-700 mb-1">Confirm New Password</label>
                            <div className="relative">
                                <Lock className="absolute left-3 top-2.5 text-slate-400" size={20} />
                                <input
                                    type="password"
                                    required
                                    value={passwords.confirm}
                                    onChange={e => setPasswords({ ...passwords, confirm: e.target.value })}
                                    className="w-full pl-10 pr-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-blue outline-none"
                                />
                            </div>
                        </div>
                        <button type="submit" className="w-full py-2 px-4 bg-brand-blue text-white font-semibold rounded-lg hover:bg-blue-700">
                            Update Password
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
};

export default ResetPassword;
