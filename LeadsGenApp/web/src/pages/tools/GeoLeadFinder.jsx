import React, { useState, useEffect, useRef } from 'react';
import { MapPin, ArrowLeft, Download, RefreshCw, Layers, Loader } from 'lucide-react';
import { Link } from 'react-router-dom';
import Card from '../../components/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Table from '../../components/ui/Table';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';

const GeoLeadFinder = () => {
    const { addToast } = useToast();
    const [view, setView] = useState('new'); // 'new' or 'history'
    const [loading, setLoading] = useState(false);
    const [leads, setLeads] = useState([]); // Filtered new leads for current batch
    const [historyLeads, setHistoryLeads] = useState([]); // All other leads
    const [currentBatchId, setCurrentBatchId] = useState(null);
    const [stats, setStats] = useState({ total: 0, lastRun: null });
    const pollingInterval = useRef(null);

    const [formData, setFormData] = useState({
        industry: '',
        city: '',
        state: '',
        country: 'USA'
    });

    // Fetch initial history
    useEffect(() => {
        fetchHistory();
        return () => stopPolling();
    }, []);

    // Polling effect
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
            // We could add logic to stop polling if status is 'completed' from backend, but current backend doesn't store batch status broadly exposed.
            // For now, we poll indefinitely while in "new" view or until user navigates away/starts new one.
            // Ideally backend returns status. We'll simplify by verifying lead count changes or just poll for a minute.
        }, 3000); // Poll every 3 seconds
    };

    const fetchHistory = async () => {
        try {
            const token = localStorage.getItem('token');
            const res = await fetch(`http://localhost:3000/leads?tool_name=Location-Based Leads&country=${formData.country}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const responseJson = await res.json();
                const data = responseJson.data || [];
                // We trust the backend returned the correct filtered list for history view
                // But we need to exclude the current batch if active.
                const history = currentBatchId
                    ? data.filter(l => l.batch_id !== currentBatchId)
                    : data;

                setHistoryLeads(history);
                setStats({
                    total: data.length, // approximation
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
            // Mocking a filter param since backend just returns all. In real app, backend supports ?batch_id=...
            // We will fetch all and filter client side as per current simple backend implementation, or we should update backend leads route.
            // Polling "all" is inefficient but fits current constraints without modifying `leads.js` which wasn't in plan explicitly but I should have.
            // I'll fetch all and filter.
            // We pass batch_id to let backend filter or we filter here. Backend supports batch_id now.
            const res = await fetch(`http://localhost:3000/leads?tool_name=Location-Based Leads&country=${formData.country}&batch_id=${batchId}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const responseJson = await res.json();
                const batchLeads = responseJson.data || []; // Backend already filters

                if (batchLeads.length > 0) {
                    setLeads(batchLeads);
                    setLoading(false); // Stop loading spinner once we have data (or keep it if we want to show 'live' incoming)
                    // If we want to show "finished", we need a signal. For now, we just show what we get.
                }
            }
        } catch (err) {
            console.error(err);
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setLeads([]); // Clear previous batch

        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3000/webhook/trigger', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    tool_name: 'Location-Based Leads',
                    ...formData
                })
            });
            const data = await res.json();

            if (res.ok) {
                addToast({ type: 'success', title: 'Workflow Started', message: 'Fetching fresh leads...' });
                setCurrentBatchId(data.batch_id);
                // View stays on 'new' but now shows results below
            } else {
                addToast({ type: 'error', title: 'Error', message: data.error || 'Submission failed' });
                setLoading(false);
            }
        } catch (err) {
            addToast({ type: 'error', title: 'Network Error', message: 'Could not connect to server.' });
            setLoading(false);
        }
    };

    const columns = [
        { header: 'Date', render: (row) => new Date(row.timestamp).toLocaleDateString() },
        { header: 'Business', accessor: 'name' }, // Using 'name' if available, fallback to industry in rendering if needed
        { header: 'City', accessor: 'city' },
        { header: 'State', accessor: 'state' },
        { header: 'Phone', accessor: 'phone' },
        { header: 'Email', accessor: 'email' },
        { header: 'Website', render: (row) => row.website && <a href={row.website} target="_blank" className="text-blue-500 hover:underline truncate max-w-[150px] block">{row.website}</a> },
        { header: 'Rating', accessor: 'rating' },
        { header: 'Reviews', accessor: 'reviews' },
        { header: 'Status', render: () => <Badge variant="success">New</Badge> },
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
                            <MapPin className="text-brand-blue" />
                            Location-Based Lead Finder
                        </h1>
                        <p className="text-slate-500 text-sm">Find B2B leads by industry and location.</p>
                    </div>
                </div>
                <div className="flex gap-4 text-sm">
                    <div className="bg-white px-4 py-2 rounded-lg border border-slate-200 shadow-sm">
                        <span className="text-slate-500">Total Leads:</span>
                        <span className="ml-2 font-bold text-brand-dark">{stats.total}</span>
                    </div>
                </div>
            </div>

            {/* Navigation Toggle */}
            <div className="flex gap-2 border-b border-slate-200">
                <button
                    onClick={() => { setView('new'); }}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${view === 'new' ? 'border-brand-blue text-brand-blue' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    Generate New Leads
                </button>
                <button
                    onClick={() => { setView('history'); fetchHistory(); }}
                    className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${view === 'history' ? 'border-brand-blue text-brand-blue' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
                >
                    Previous Leads
                </button>
            </div>

            {/* Content */}
            <div className="min-h-[400px]">
                {view === 'new' ? (
                    <div className="space-y-8 mt-6">
                        <Card title="Start New Search">
                            <form onSubmit={handleSubmit} className="space-y-6">
                                <Input
                                    label="Industry / Niche"
                                    placeholder="e.g. Dentists"
                                    value={formData.industry}
                                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                                    required
                                    disabled={loading}
                                />
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <Input
                                        label="City"
                                        placeholder="e.g. Austin"
                                        value={formData.city}
                                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                                        required
                                        disabled={loading}
                                    />
                                    <Input
                                        label="State"
                                        placeholder="e.g. TX"
                                        value={formData.state}
                                        onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                                        required
                                        disabled={loading}
                                    />
                                </div>
                                <div>
                                    <label className="block text-sm font-medium text-slate-700 mb-1.5">Country</label>
                                    <select
                                        className="flex h-10 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand-blue"
                                        value={formData.country}
                                        onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                                        disabled={loading}
                                    >
                                        <option value="USA">United States</option>
                                        <option value="Canada">Canada</option>
                                    </select>
                                </div>

                                <div className="pt-4">
                                    <Button type="submit" isLoading={loading} className="w-full" size="lg">
                                        {loading ? 'Finding Leads...' : 'Generate New Leads'}
                                    </Button>
                                    <p className="text-center text-xs text-slate-400 mt-4">
                                        Triggers workflow to fetch leads from external sources.
                                    </p>
                                </div>
                            </form>
                        </Card>

                        {/* Recent Batch Results */}
                        {(leads.length > 0 || currentBatchId) && (
                            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
                                <div className="flex items-center justify-between">
                                    <h3 className="text-lg font-semibold flex items-center gap-2">
                                        <RefreshCw size={18} className={`${loading ? 'animate-spin' : ''}`} />
                                        Current Batch Results
                                    </h3>
                                    <Badge variant="primary">{leads.length} New Leads</Badge>
                                </div>
                                <Table columns={columns} data={leads} loading={loading && leads.length === 0} />
                            </div>
                        )}
                    </div>
                ) : (
                    <div className="space-y-4 mt-6">
                        <div className="flex justify-between items-center">
                            <h3 className="text-lg font-semibold">Historical Leads</h3>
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

export default GeoLeadFinder;
