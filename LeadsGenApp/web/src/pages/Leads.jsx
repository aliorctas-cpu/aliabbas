import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import Table from '../components/Table';
import { Download, RefreshCw, Filter, Search, ChevronLeft, ChevronRight, Calendar, Star } from 'lucide-react';
import Button from '../components/ui/Button';
import LeadDetailsModal from '../components/LeadDetailsModal';
import { useToast } from '../components/ui/Toast';
import { api } from '../services/api';

const Leads = () => {
    const { addToast } = useToast();
    const location = useLocation();
    const [leads, setLeads] = useState([]);
    const [loading, setLoading] = useState(true);
    const [syncing, setSyncing] = useState(false);
    const [selectedLead, setSelectedLead] = useState(null);

    // Pagination & Filters
    const [page, setPage] = useState(1);
    const [limit] = useState(1000);
    const [totalPages, setTotalPages] = useState(1);

    // Tabs map to "tool_name" + "country" or other params
    const [activeTab, setActiveTab] = useState('Instagram Leads');
    const [searchQuery, setSearchQuery] = useState('');
    const [filters, setFilters] = useState({
        city: '',
        state: '',
        status: '',
        category: '',
        rating: '',
        analysis: ''
        // Date filter could be added if needed
    });

    // Handle Drill-down from Dashboard
    useEffect(() => {
        if (location.state) {
            const { activeTab, filters: incomingFilters } = location.state;
            if (activeTab) setActiveTab(activeTab);
            if (incomingFilters) {
                setFilters(prev => ({ ...prev, ...incomingFilters }));
            }
            // Clear state history to prevent re-applying on reload (optional but good UX)
            // window.history.replaceState({}, document.title);
        }
    }, [location.state]);

    const isHighValue = (lead) => {
        if (!lead.business_analysis) return false;
        const keywords = ['high value', 'good fit', 'strong', 'potential', 'opportunity'];
        const text = lead.business_analysis.toLowerCase();
        return keywords.some(k => text.includes(k));
    };

    const [totalLeads, setTotalLeads] = useState(0);

    const fetchLeads = async (signal) => {
        setLoading(true);
        try {
            let data;

            // Unified DB Fetch for All Tabs
            const params = {
                page,
                limit,
                search: searchQuery,
                ...filters
            };

            if (activeTab === 'USA Leads') {
                params.tool_name = 'Location-Based Leads';
                params.country = 'USA';
            } else if (activeTab === 'Canada Leads') {
                params.tool_name = 'Location-Based Leads';
                params.country = 'Canada';
            } else if (activeTab === 'Instagram Leads') {
                params.source_tab = 'Instagram';
            }

            data = await api.getLeads(params, signal);

            if (data && data.data) {
                setLeads(data.data);
                setTotalPages(data.pagination.totalPages);
                setTotalLeads(data.pagination.total);
            }

        } catch (err) {
            if (err.name === 'AbortError') return;
            console.error(err);
            const msg = activeTab === 'Instagram Leads'
                ? 'Unable to fetch Instagram leads. Please try again later.'
                : 'Failed to load leads.';
            addToast({ type: 'error', title: 'Error', message: msg });
        } finally {
            setLoading(false);
        }
    };

    // Debounce Search & Filter
    useEffect(() => {
        const controller = new AbortController();
        const timer = setTimeout(() => {
            setPage(1); // Reset to page 1 on search or filter change
            fetchLeads(controller.signal);
        }, 300);
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [searchQuery, activeTab, filters]);

    // Fetch on page change (skip if search change triggered it)
    useEffect(() => {
        const controller = new AbortController();
        fetchLeads(controller.signal);
        return () => controller.abort();
    }, [page]);

    // Real-time Sync on Instagram Tab Switch NOT needed anymore as we fetch live
    useEffect(() => {
        // No-op for Instagram sync, but strictly for DB powered tabs if needed or remove entirely
    }, [activeTab]);

    const handleSync = async () => {
        setSyncing(true);
        try {
            const result = await api.syncLeads();
            addToast({
                type: 'success',
                title: 'Sync Complete',
                message: `Processed ${result.count || 0} records. New: ${result.new}, Updated: ${result.updated}`
            });
            fetchLeads();
        } catch (e) {
            addToast({ type: 'error', title: 'Sync Failed', message: 'Could not sync with Google Sheets.' });
        } finally {
            setSyncing(false);
        }
    };

    // Unique values for Filter Dropdowns (Ideally fetched from API for scalability, but using text inputs for some)
    const uniqueStatuses = ['New Lead', 'Called', 'Email Sent', 'Called + Email Sent', 'Follow Up', 'Not Interested'];

    const [expandedEmailId, setExpandedEmailId] = useState(null);

    const toggleEmailBody = (e, id) => {
        e.stopPropagation();
        setExpandedEmailId(expandedEmailId === id ? null : id);
    };

    // Helper for formatting date
    const formatDate = (dateString) => {
        if (!dateString) return '';
        return new Date(dateString).toLocaleDateString();
    };

    const locationColumns = [
        {
            header: 'ID',
            accessor: 'id',
            className: 'w-[30px] truncate',
            render: (row) => <span title={row.id}>{row.id}</span>
        },
        {
            header: 'Name',
            accessor: 'name',
            className: 'w-[80px] truncate',
            render: (row) => <span title={row.name}>{row.name}</span>
        },
        {
            header: 'Email',
            accessor: 'email',
            className: 'w-[110px] truncate',
            render: (row) => <span title={row.email}>{row.email}</span>
        },
        {
            header: 'Category',
            accessor: 'category',
            className: 'w-[80px] truncate',
            render: (row) => {
                const val = row.category || row.title || row.industry || '-';
                return <span title={val}>{val}</span>;
            }
        },
        {
            header: 'Status',
            accessor: 'status',
            className: 'w-[55px] truncate',
            render: (row) => <span title={row.status}>{row.status}</span>
        }
    ];

    const instagramColumns = [
        {
            header: 'ID',
            accessor: 'id',
            className: 'w-[30px] truncate',
            render: (row) => <span title={row.id}>{row.id}</span>
        },
        {
            header: 'Name',
            accessor: 'name',
            className: 'w-[150px] truncate',
            render: (row) => <span title={row.name}>{row.name}</span>
        },
        {
            header: 'Username',
            accessor: 'instagram_username',
            className: 'w-[120px] truncate',
            render: (row) => <span title={row.instagram_username}>{row.instagram_username}</span>
        },
        {
            header: 'Instagram Profile URL',
            accessor: 'instagram_profile_url',
            className: 'w-[200px] truncate text-blue-600 hover:underline cursor-pointer',
            render: (row) => (
                <a
                    href={row.instagram_profile_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                >
                    {row.instagram_profile_url}
                </a>
            )
        },
        {
            header: 'Followers',
            accessor: 'instagram_followers',
            className: 'w-[100px] truncate',
            render: (row) => <span title={row.instagram_followers}>{row.instagram_followers}</span>
        },
        {
            header: 'Profile Description',
            accessor: 'instagram_description',
            className: 'w-[250px] truncate',
            render: (row) => <span title={row.instagram_description}>{row.instagram_description}</span>
        }
    ];

    const columns = activeTab === 'Instagram Leads' ? instagramColumns : locationColumns;

    const handleRowClick = (row) => {
        if (activeTab === 'Instagram Leads' && row.instagram_profile_url) {
            window.open(row.instagram_profile_url, '_blank');
        } else {
            setSelectedLead(row);
        }
    };

    return (
        <div className="space-y-6 h-full flex flex-col w-full overflow-hidden">
            {/* Top Bar */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <h1 className="text-2xl font-bold text-slate-900">{activeTab} Manager</h1>
                <div className="flex items-center gap-2">
                    <Button variant="outline" onClick={handleSync} isLoading={syncing}>
                        <RefreshCw size={16} className={`mr-2 ${syncing ? 'animate-spin' : ''}`} />
                        Refresh
                    </Button>
                    <Button variant="outline">
                        <Download size={16} className="mr-2" /> Export
                    </Button>
                </div>
            </div>

            {/* Tabs */}
            <div className="border-b border-slate-200">
                <div className="flex gap-6">
                    {['Instagram Leads', 'USA Leads', 'Canada Leads'].map(tab => (
                        <button
                            key={tab}
                            onClick={() => { setActiveTab(tab); setPage(1); setFilters({ city: '', state: '', status: '', category: '', rating: '', analysis: '' }); }}
                            className={`pb-4 text-sm font-medium border-b-2 transition-colors ${activeTab === tab
                                ? 'border-brand-blue text-brand-blue'
                                : 'border-transparent text-slate-500 hover:text-slate-700'
                                }`}
                        >
                            {tab}
                        </button>
                    ))}
                </div>
            </div>

            {/* Filters Bar */}
            <div className="flex flex-wrap items-center gap-4 bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
                <div className="relative flex-[2] min-w-[200px]">
                    <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                        type="text"
                        placeholder="Search Name, Email, City..."
                        className="w-full pl-10 pr-4 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue/50"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                    />
                </div>

                <div className="flex flex-wrap items-center gap-2 flex-[3]">
                    <Filter size={16} className="text-slate-400 mr-1" />

                    <input
                        className="w-24 text-sm border border-slate-200 rounded-md px-2 py-1.5"
                        placeholder="City"
                        value={filters.city}
                        onChange={(e) => setFilters({ ...filters, city: e.target.value })}
                    />
                    <input
                        className="w-24 text-sm border border-slate-200 rounded-md px-2 py-1.5"
                        placeholder="State"
                        value={filters.state}
                        onChange={(e) => setFilters({ ...filters, state: e.target.value })}
                    />
                    <input
                        className="w-32 text-sm border border-slate-200 rounded-md px-2 py-1.5"
                        placeholder="Category"
                        value={filters.category}
                        onChange={(e) => setFilters({ ...filters, category: e.target.value })}
                    />

                    <select
                        className="w-32 text-sm border border-slate-200 rounded-md px-2 py-1.5 text-slate-600 bg-white"
                        value={filters.status}
                        onChange={(e) => setFilters({ ...filters, status: e.target.value })}
                    >
                        <option value="">Status</option>
                        {uniqueStatuses.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>

                    <input
                        className="w-24 text-sm border border-slate-200 rounded-md px-2 py-1.5"
                        placeholder="Min Rating"
                        type="number"
                        min="0" max="5" step="0.5"
                        value={filters.rating}
                        onChange={(e) => setFilters({ ...filters, rating: e.target.value })}
                    />

                    <input
                        className="w-32 text-sm border border-slate-200 rounded-md px-2 py-1.5"
                        placeholder="Analysis Keyword"
                        value={filters.analysis}
                        onChange={(e) => setFilters({ ...filters, analysis: e.target.value })}
                    />

                    {Object.values(filters).some(Boolean) && (
                        <button onClick={() => setFilters({ city: '', state: '', status: '', category: '', rating: '', analysis: '' })} className="text-xs text-red-500 hover:underline ml-2">
                            Clear
                        </button>
                    )}
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                <Table
                    columns={columns}
                    data={leads}
                    loading={loading}
                    onRowClick={handleRowClick}
                    rowClassName={(row) => isHighValue(row) ? 'bg-amber-50/50 hover:bg-amber-100/50 border-l-4 border-l-amber-400' : ''}
                    pagination={{
                        page,
                        limit,
                        total: totalLeads,
                        totalPages
                    }}
                    onPageChange={setPage}
                    containerClassName="flex-1 overflow-y-auto overflow-x-hidden border-b border-slate-200"
                    rowHeightClass="h-[22px]"
                />
            </div>

            {/* Modal */}
            {selectedLead && (
                <LeadDetailsModal
                    lead={selectedLead}
                    onClose={() => setSelectedLead(null)}
                    onUpdate={(updatedLead) => {
                        // Update local state to reflect changes without full re-fetch
                        setLeads(leads.map(l => l.id === updatedLead.id ? { ...l, ...updatedLead } : l));
                    }}
                />
            )}
        </div>
    );
};

export default Leads;
