import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RefreshCw } from 'lucide-react';
import { api } from '../services/api';

const DashboardDrillDown = () => {
    const { type } = useParams();
    const [searchParams] = useSearchParams();
    const source = searchParams.get('source') || 'All';
    const navigate = useNavigate();

    const [leads, setLeads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [title, setTitle] = useState('');

    useEffect(() => {
        // Set Title based on Type + Source
        let typeLabel = "Leads";
        if (type === 'newToday') typeLabel = "New Leads Today";
        if (type === 'emailsSent') typeLabel = "Emails Sent";
        if (type === 'followUps') typeLabel = "Pending Follow-ups";
        if (type === 'total') typeLabel = "Total Leads";

        setTitle(`${typeLabel} (${source})`);

        fetchLeads();
    }, [type, source]);

    const fetchLeads = async () => {
        setLoading(true);
        try {
            const data = await api.getDashboardLeads(type, source);
            setLeads(data || []);
        } catch (err) {
            console.error("Failed to load drill-down leads", err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="min-h-screen bg-slate-50">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-6 py-4 flex items-center justify-between shadow-sm">
                <div className="flex items-center gap-4">
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="p-2 -ml-2 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-50 transition-colors"
                    >
                        <ArrowLeft size={20} />
                    </button>
                    <div>
                        <h1 className="text-xl font-bold text-slate-900">{title}</h1>
                        <p className="text-slate-500 text-sm">{leads.length} leads found</p>
                    </div>
                </div>
                <button
                    onClick={fetchLeads}
                    className="p-2 text-slate-400 hover:text-brand-blue rounded-full hover:bg-slate-50"
                >
                    <RefreshCw size={20} />
                </button>
            </header>

            {/* List */}
            <main className="max-w-7xl mx-auto px-6 py-8">
                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-medium">
                                <tr>
                                    <th className="px-6 py-4">Name</th>
                                    <th className="px-6 py-4">Status</th>
                                    <th className="px-6 py-4">Email</th>
                                    <th className="px-6 py-4">Phone</th>
                                    <th className="px-6 py-4">Date</th>
                                    <th className="px-6 py-4">Source</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {loading ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-10 text-center text-slate-400">Loading...</td>
                                    </tr>
                                ) : leads.length === 0 ? (
                                    <tr>
                                        <td colSpan="6" className="px-6 py-10 text-center text-slate-400">No leads found for this criteria.</td>
                                    </tr>
                                ) : (
                                    leads.map(lead => (
                                        <tr key={lead.id} className="hover:bg-slate-50 transition-colors">
                                            <td className="px-6 py-4 font-medium text-slate-900">{lead.name || 'N/A'}</td>
                                            <td className="px-6 py-4">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium
                                                    ${lead.status === 'New Lead' ? 'bg-blue-100 text-blue-800' :
                                                        lead.status === 'Follow Up' ? 'bg-orange-100 text-orange-800' :
                                                            lead.status === 'Email Sent' ? 'bg-purple-100 text-purple-800' :
                                                                'bg-slate-100 text-slate-800'}`}>
                                                    {lead.status}
                                                </span>
                                            </td>
                                            <td className="px-6 py-4 text-slate-500 truncate max-w-[200px]">{lead.email}</td>
                                            <td className="px-6 py-4 text-slate-500">{lead.phone}</td>
                                            <td className="px-6 py-4 text-slate-500">
                                                {new Date(lead.timestamp).toLocaleDateString()}
                                            </td>
                                            <td className="px-6 py-4 text-slate-400 text-xs uppercase tracking-wider">
                                                {lead.source_tab || 'Unknown'}
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default DashboardDrillDown;
