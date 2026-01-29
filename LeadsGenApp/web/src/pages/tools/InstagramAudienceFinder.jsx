import React, { useState, useEffect, useRef } from 'react';
import { Instagram, ArrowLeft, Download, ExternalLink, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../../components/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';

const InstagramAudienceFinder = () => {
    const { addToast } = useToast();
    const [view, setView] = useState('new');
    const [loading, setLoading] = useState(false);
    const [leads, setLeads] = useState([]); // Filtered new leads for current batch
    const [historyLeads, setHistoryLeads] = useState([]);
    const [currentBatchId, setCurrentBatchId] = useState(null);
    const [stats, setStats] = useState({ total: 0, lastRun: null });
    const pollingInterval = useRef(null);

    const [formData, setFormData] = useState({
        username: '',
        state: '',
        city: '',
        country: 'USA'
    });

    useEffect(() => {
        fetchHistory();
        return () => stopPolling();
    }, []);

    useEffect(() => {
        if (currentBatchId) {
            startPolling(currentBatchId);
        }
    }, [currentBatchId]);

    const stopPolling = () => {
        if (pollingInterval.current) {
            clearInterval(pollingInterval.current);
            pollingInterval.current = null;
        }
    };

    const startPolling = (batchId) => {
        stopPolling();
        pollingInterval.current = setInterval(async () => {
            await fetchBatchResults(batchId);
        }, 3000);
    };

    const fetchHistory = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3000/leads?tool_name=Instagram Profile Scraper', {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const responseJson = await res.json();
                const data = responseJson.data || [];
                // Backend will filter by tool, we just filter current batch out
                const history = currentBatchId
                    ? data.filter(l => l.batch_id !== currentBatchId)
                    : data;
                setHistoryLeads(history);
                setStats({
                    total: data.length,
                    lastRun: data.length > 0 ? data[0].timestamp : null
                });
            }
        } catch (err) {
            console.error(err);
        }
    };

    const fetchBatchResults = async (batchId) => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:3000/leads?tool_name=Instagram Profile Scraper&batch_id=${batchId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const responseJson = await res.json();
                const batchLeads = responseJson.data || [];

                if (batchLeads.length > 0) {
                    setLeads(batchLeads);
                    setLoading(false);
                }
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setLeads([]);

        try {
            const token = localStorage.getItem('token');
            // Using the generic /trigger endpoint now
            const res = await fetch('http://localhost:3000/webhook/trigger', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    tool_name: 'Instagram Profile Scraper',
                    username: formData.username,
                    city: formData.city, // Pass extra data for logging
                    state: formData.state,
                    country: formData.country
                })
            });
            const data = await res.json();

            if (res.ok) {
                addToast({ type: 'success', title: 'Workflow Started', message: `Finding profiles...` });
                setCurrentBatchId(data.batch_id);
                // Remain on 'new' view to show live results
            } else {
                addToast({ type: 'error', title: 'Error', message: data.error || 'Failed to start' });
                setLoading(false);
            }
        } catch (err) {
            addToast({ type: 'error', title: 'Error', message: 'Network error' });
            setLoading(false);
        }
    };

    const columns = [
        { header: 'Date', render: (row) => new Date(row.timestamp).toLocaleDateString() },
        {
            header: 'Profile',
            accessor: 'industry',
            render: (row) => (
                <div className="flex items-center gap-2">
                    <div className="bg-gradient-to-tr from-yellow-400 to-purple-600 w-8 h-8 rounded-full flex items-center justify-center text-white font-bold text-xs">
                        {row.industry?.charAt(0).toUpperCase()}
                    </div>
                </div>
            )
        },
        { header: 'Username', render: (row) => <a href={`https://instagram.com/${row.industry}`} target="_blank" className="text-blue-500 hover:underline">@{row.industry}</a> },
        { header: 'Name', accessor: 'name' },
        { header: 'Followers', accessor: 'followers' },
        { header: 'Description', render: (row) => <span className="text-slate-500 italic truncate max-w-[200px]" title={row.profile_description}>{row.profile_description}</span> },
        { header: 'Status', render: () => <Badge variant="success">Scraped</Badge> },
    ];

    return (
        <div className="space-y-6">
            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex items-center gap-4">
                    <Link to="/tools" className="p-2 hover:bg-slate-100 rounded-full transition-colors text-slate-500">
                        <ArrowLeft size={20} />
                    </Link>
                    <div>
                        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
                            <Instagram className="text-pink-600" />
                            Instagram Lead Scraper
                        </h1>
                        <p className="text-slate-500 text-sm">Target audiences and extract contact info from Instagram.</p>
                    </div>
                </div>
                <div className="flex gap-4 text-sm">
                    <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm">
                        <span className="text-slate-500">Total Profiles:</span>
                        <span className="ml-2 font-bold text-brand-dark">{stats.total}</span>
                    </div>
                </div>
            </div>

            {/* Navigation Toggle */}
            <div className="flex gap-2 border-b border-slate-200">
                <button
                    onClick={() => setView('new')}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${view === 'new' ? 'border-pink-600 text-pink-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    Find New Profiles
                </button>
                <button
                    onClick={() => { setView('history'); fetchHistory(); }}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${view === 'history' ? 'border-pink-600 text-pink-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    Previous Leads
                </button>
            </div>

            {/* Content */}
            <div className="min-h-[400px]">
                {view === 'new' ? (
                    <div className="space-y-8 mt-6">
                        <Card title="Audience Search Parameters">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <Input
                                    label="Who are you looking for?"
                                    placeholder="e.g. Fitness Coaches, Makeup Artists"
                                    value={formData.username}
                                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                                    required
                                    className="focus:ring-pink-500"
                                    disabled={loading}
                                />

                                <div className="grid grid-cols-2 gap-6">
                                    <Input
                                        label="City"
                                        placeholder="e.g. Los Angeles"
                                        value={formData.city}
                                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                        className="focus:ring-pink-500"
                                        required
                                        disabled={loading}
                                    />
                                    <Input
                                        label="State"
                                        placeholder="e.g. CA"
                                        value={formData.state}
                                        onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                        className="focus:ring-pink-500"
                                        required
                                        disabled={loading}
                                    />
                                </div>

                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Country</label>
                                    <select
                                        className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-pink-500 focus:border-transparent"
                                        required
                                        disabled={loading}
                                        value={formData.country}
                                        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                                    >
                                        <option value="USA">United States</option>
                                        <option value="Canada">Canada</option>
                                        <option value="UK">United Kingdom</option>
                                    </select>
                                </div>

                                <div className="pt-4">
                                    <Button
                                        type="submit"
                                        isLoading={loading}
                                        className="w-full bg-pink-600 hover:bg-pink-700 text-white"
                                        size="lg"
                                    >
                                        {loading ? 'Running Scraper...' : 'Start Scraping'}
                                    </Button>
                                </div>
                            </form>
                        </Card>

                        {/* Poll Results */}
                        {(leads.length > 0 || currentBatchId) && (
                            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-semibold flex items-center gap-2">
                                        <RefreshCw size={18} className={`${loading ? 'animate-spin' : ''}`} />
                                        Current Batch Results
                                    </h3>
                                    <Badge variant="primary">{leads.length} Profiles</Badge>
                                </div>
                                <Table columns={columns} data={leads} loading={loading && leads.length === 0} />
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4 mt-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-semibold">Scraped Profiles (History)</h3>
                            <Button variant="outline" size="sm">
                                <Download className="mr-2 h-4 w-4" />
                                Export CSV
                            </Button>
                        </div>
                        <Table columns={columns} data={historyLeads} />
                    </div>
                )}
            </div>

        </div>
    );
};

export default InstagramAudienceFinder;
