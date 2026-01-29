import React, { useState } from 'react';
import Card from '../Card';
import { AlertTriangle, CheckCircle, MapPin } from 'lucide-react';

const LocationTool = () => {
    const [formData, setFormData] = useState({ industry: '', city: '', state: '', country: 'USA' });
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3000/webhook/location-based-leads', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });
            const data = await res.json();
            if (res.ok) {
                setToast({ type: 'success', message: 'Lead generation started successfully!' });
                setFormData({ ...formData, industry: '', city: '' });
            } else {
                setToast({ type: 'error', message: data.error || 'Submission failed' });
            }
        } catch (err) {
            setToast({ type: 'error', message: 'Network error' });
        } finally {
            setLoading(false);
            setTimeout(() => setToast(null), 3000);
        }
    };

    return (
        <Card title="Location-Based Leads" className="h-full">
            <div className="flex items-center gap-2 mb-4 text-slate-500 text-sm">
                <MapPin size={16} />
                <span>Find leads by location and industry.</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Industry</label>
                    <input
                        type="text"
                        required
                        value={formData.industry}
                        onChange={e => setFormData({ ...formData, industry: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent outline-none"
                        placeholder="e.g. Real Estate"
                    />
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">City</label>
                        <input
                            type="text"
                            required
                            value={formData.city}
                            onChange={e => setFormData({ ...formData, city: e.target.value })}
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                            placeholder="e.g. Austin"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-slate-700 mb-1">State</label>
                        <input
                            type="text"
                            required
                            value={formData.state}
                            onChange={e => setFormData({ ...formData, state: e.target.value })}
                            className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                            placeholder="e.g. TX"
                        />
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Country</label>
                    <select
                        value={formData.country}
                        onChange={e => setFormData({ ...formData, country: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent"
                    >
                        <option value="USA">USA</option>
                        <option value="Canada">Canada</option>
                    </select>
                </div>
                <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-2 px-4 bg-brand-blue text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors ${loading ? 'opacity-75 cursor-not-allowed' : ''}`}
                >
                    {loading ? 'Processing...' : 'Run Tool'}
                </button>
            </form>
            {toast && (
                <div className={`mt-4 p-3 rounded-lg text-sm flex items-center gap-2 ${toast.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {toast.type === 'error' && <AlertTriangle size={16} />}
                    {toast.type === 'success' && <CheckCircle size={16} />}
                    {toast.message}
                </div>
            )}
        </Card>
    );
};

export default LocationTool;
