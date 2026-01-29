import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Search, Bell, RefreshCw, Plus, Clock, History, ChevronDown
} from 'lucide-react';
import RadialProgress from '../components/RadialProgress';
import LeadCard from '../components/LeadCard';
import LeadDetailsModal from '../components/LeadDetailsModal';
import { api } from '../services/api';

const Dashboard = () => {
    const navigate = useNavigate();
    const [leads, setLeads] = useState([]); // Recent leads for table
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [selectedLead, setSelectedLead] = useState(null);
    const [searchTerm, setSearchTerm] = useState('');

    // Filter States
    const [filters, setFilters] = useState({
        country: 'All',
        status: 'All',
        category: 'All'
    });

    // State for Metrics (Backend Driven)
    const [metrics, setMetrics] = useState({
        total: 0,
        newToday: 0,
        emailsSent: 0,
        followUps: 0
    });

    const [upcomingFollowUps, setUpcomingFollowUps] = useState([]);

    // Fetch Data
    const fetchData = async () => {
        setLoading(true);
        try {
            // 1. Get Strict Stats from Backend
            const stats = await api.getDashboardStats(filters.country);
            setMetrics(stats);

            // 2. Get Recent Leads for the Table (Small limit)
            const recentParams = { limit: 10, page: 1 };
            if (filters.country === 'USA') {
                recentParams.tool_name = 'Location-Based Leads';
                recentParams.country = 'USA';
            } else if (filters.country === 'Canada') {
                recentParams.tool_name = 'Location-Based Leads';
                recentParams.country = 'Canada';
            } else if (filters.country === 'Instagram') {
                recentParams.tool_name = 'Instagram Profile Scraper';
            }

            const recentRes = await api.getLeads(recentParams);
            setLeads(recentRes.data || []);

            // 3. Get Upcoming Follow-ups (Limit 5, Status='Follow Up', Sort by Date)
            const followUpParams = { ...recentParams, limit: 5, status: 'Follow Up', sortBy: 'follow_up_date', sortOrder: 'ASC' };
            const followUpRes = await api.getLeads(followUpParams);
            setUpcomingFollowUps(followUpRes.data || []);

        } catch (err) {
            console.error("Failed to fetch dashboard data", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
        // REMOVED AUTO-SYNC to prevent write-on-read side effects.
        // Sync is now manual only via Refresh button.
    }, [filters.country]); // Refetch when filter changes

    const handleRefresh = async () => {
        setRefreshing(true);
        try {
            await api.syncLeads();
            await fetchData();
        } finally {
            setRefreshing(false);
        }
    };

    // Client-side search only for the "Recent Leads" table display
    const filteredLeads = useMemo(() => {
        return leads.filter(lead => {
            const matchesSearch = searchTerm === '' ||
                lead.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
                lead.email?.toLowerCase().includes(searchTerm.toLowerCase());
            return matchesSearch;
        });
    }, [leads, searchTerm]);

    // Drill-down Navigation (ISOLATED)
    const handleMetricClick = (type) => {
        // Navigate to dedicated Dashboard internal page
        // PRESERVE FILTER: Pass current source context
        const sourceParam = filters.country !== 'All' ? `?source=${filters.country}` : '';
        navigate(`/dashboard/view/${type}${sourceParam}`);
    };

    return (
        <div className="min-h-screen bg-slate-50 pb-10">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 sticky top-0 z-30 px-6 py-4 flex items-center justify-between shadow-sm">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
                    <p className="text-slate-500 text-sm">Welcome, Alex!</p>
                </div>
                <div className="flex items-center gap-4">
                    <button className="p-2 text-slate-400 hover:text-brand-blue relative">
                        <Bell />
                        <span className="absolute top-1 right-2 w-2 h-2 bg-red-500 rounded-full border border-white"></span>
                    </button>
                    <div className="flex items-center gap-2 cursor-pointer hover:bg-slate-50 p-1 rounded-full pr-3 border border-transparent hover:border-slate-200 transition-all">
                        <div className="w-8 h-8 rounded-full bg-brand-blue text-white flex items-center justify-center font-bold">A</div>
                        <ChevronDown size={14} className="text-slate-400" />
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-8 space-y-8">

                {/* Search & Actions Bar */}
                <div className="flex flex-col md:flex-row gap-4 justify-between items-center">
                    <div className="relative w-full md:w-96">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                        <input
                            type="text"
                            placeholder="Search leads..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-blue/20 focus:border-brand-blue transition-all"
                        />
                    </div>

                    <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto pb-2 md:pb-0">
                        {/* Filter Chips */}
                        <div className="flex bg-white rounded-lg p-1 border border-slate-200 shadow-sm">
                            {['All', 'USA', 'Canada', 'Instagram'].map(c => (
                                <button
                                    key={c}
                                    onClick={() => setFilters({ ...filters, country: c })}
                                    className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${filters.country === c ? 'bg-slate-900 text-white shadow-md' : 'text-slate-500 hover:bg-slate-50'
                                        }`}
                                >
                                    {c}
                                </button>
                            ))}
                        </div>

                        {/* Quick Actions */}
                        <button
                            onClick={handleRefresh}
                            disabled={refreshing}
                            className={`p-2 rounded-full bg-white border border-slate-200 text-slate-600 hover:text-brand-blue hover:border-brand-blue transition-all shadow-sm ${refreshing ? 'animate-spin' : ''}`}
                            title="Refresh Data"
                        >
                            <RefreshCw size={20} />
                        </button>
                        <button className="flex items-center gap-2 px-4 py-2 bg-brand-blue text-white rounded-xl font-medium shadow-lg shadow-blue-500/30 hover:bg-blue-600 transition-all active:scale-95">
                            <Plus size={18} /> <span>New Lead</span>
                        </button>
                    </div>
                </div>

                {/* Metrics Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm hover:shadow-md transition-all">
                        <RadialProgress
                            percentage={Math.min((metrics.total / 1000) * 100, 100)} // Arbitrary target
                            value={metrics.total}
                            label="Total Leads"
                            subLabel="Target: 1000"
                            color="text-blue-500"
                            onClick={() => handleMetricClick('total')}
                        />
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm hover:shadow-md transition-all">
                        <RadialProgress
                            percentage={metrics.total > 0 ? (metrics.newToday / metrics.total) * 100 : 0}
                            value={metrics.newToday}
                            label="New Today"
                            color="text-teal-500"
                            onClick={() => handleMetricClick('newToday')}
                        />
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm hover:shadow-md transition-all">
                        <RadialProgress
                            percentage={metrics.total > 0 ? (metrics.emailsSent / metrics.total) * 100 : 0}
                            value={metrics.emailsSent}
                            label="Emails Sent"
                            color="text-purple-500"
                            onClick={() => handleMetricClick('emailsSent')}
                        />
                    </div>
                    <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-sm hover:shadow-md transition-all">
                        <RadialProgress
                            percentage={metrics.total > 0 ? (metrics.followUps / metrics.total) * 100 : 0}
                            value={metrics.followUps}
                            label="Pending Follow-ups"
                            color="text-pink-500"
                            onClick={() => handleMetricClick('followUps')}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    {/* Recent Leads (Left 2/3) */}
                    <div className="lg:col-span-2 space-y-4">
                        <div className="flex items-center justify-between">
                            <h2 className="text-xl font-bold text-slate-800">Recent Leads</h2>
                            <button onClick={() => navigate('/leads')} className="text-sm text-brand-blue font-medium hover:underline">View All</button>
                        </div>
                        {/* Scroll Container */}
                        <div className="flex gap-4 overflow-x-auto pb-6 scrollbar-hide -mx-2 px-2">
                            {filteredLeads.slice(0, 10).map((lead) => (
                                <LeadCard key={lead.id} lead={lead} onClick={() => setSelectedLead(lead)} />
                            ))}
                            {filteredLeads.length === 0 && (
                                <div className="w-full text-center py-10 text-slate-400 bg-white rounded-xl border border-dashed border-slate-200">
                                    No leads match your filters
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Upcoming Follow-ups (Right 1/3) */}
                    <div className="space-y-4">
                        <h2 className="text-xl font-bold text-slate-800">Upcoming Follow-ups</h2>
                        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 space-y-3">
                            {upcomingFollowUps.map((lead) => (
                                <div key={lead.id} onClick={() => setSelectedLead(lead)} className="flex items-center gap-3 p-3 rounded-lg hover:bg-slate-50 cursor-pointer transition-colors group">
                                    <div className="p-2 bg-orange-100 text-orange-600 rounded-lg group-hover:bg-orange-200 transition-colors">
                                        <Clock size={18} />
                                    </div>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-medium text-slate-900 truncate">{lead.name}</p>
                                        <p className="text-xs text-slate-500">{new Date(lead.follow_up_date).toLocaleDateString()}</p>
                                    </div>
                                    <div className="h-2 w-2 rounded-full bg-orange-500"></div>
                                </div>
                            ))}
                            {upcomingFollowUps.length === 0 && (
                                <p className="text-center text-slate-400 text-sm py-4">No pending follow-ups</p>
                            )}
                        </div>

                        <div className="bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl p-6 text-white shadow-lg relative overflow-hidden group cursor-pointer" onClick={() => navigate('/tools')}>
                            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition-transform">
                                <History size={100} />
                            </div>
                            <h3 className="text-lg font-bold mb-1 relative z-10">Search History</h3>
                            <p className="text-indigo-100 text-sm mb-4 relative z-10">Jump back to your previous searches</p>
                            <button className="bg-white/20 hover:bg-white/30 backdrop-blur-sm px-4 py-2 rounded-lg text-sm font-medium transition-colors relative z-10">
                                View History
                            </button>
                        </div>
                    </div>
                </div>

            </main>

            {selectedLead && (
                <LeadDetailsModal
                    lead={selectedLead}
                    onClose={() => setSelectedLead(null)}
                    onUpdate={(updatedLead) => {
                        setLeads(leads.map(l => l.id === updatedLead.id ? updatedLead : l));
                        setSelectedLead(updatedLead);
                        // Refresh Data to update stats
                        fetchData();
                    }}
                />
            )}
        </div>
    );
};

export default Dashboard;
