import React, { useState, useEffect, useRef } from 'react';
import Card from '../Card';
import { AlertTriangle, CheckCircle, Instagram, Loader2, RefreshCw } from 'lucide-react';
import { api } from '../../services/api'; // Correct path
import Table from '../Table'; // Correct path

const InstagramTool = () => {
    const [formData, setFormData] = useState({ username: '' });
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState(null);
    const [currentBatchId, setCurrentBatchId] = useState(null);
    const [batchLeads, setBatchLeads] = useState([]);
    const [fetchingResults, setFetchingResults] = useState(false);

    // Polling ref to stop on unmount
    const pollTimeout = useRef(null);
    const startTimeRef = useRef(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setCurrentBatchId(null);
        setBatchLeads([]);

        // Mark start time (ISO string) - Subtract 10 minutes buffer for clock drift
        const now = new Date();
        now.setMinutes(now.getMinutes() - 10);
        startTimeRef.current = now.toISOString();

        try {
            const token = localStorage.getItem('token');
            const res = await fetch('http://localhost:3000/webhook/instagram-profile-scraper', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify(formData)
            });
            const data = await res.json();
            if (res.ok) {
                setToast({ type: 'success', message: 'Scraping started! Fetching results...' });
                setFormData({ username: '' });
                if (data.batch_id) {
                    setCurrentBatchId(data.batch_id);
                } else {
                    // Fallback: Set a flag to force time-based polling if no batch ID returned
                    setCurrentBatchId('pending-time-window');
                }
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

    const fetchBatchResults = async () => {
        if (!startTimeRef.current) return;
        setFetchingResults(true);

        try {
            const params = { limit: 100 };

            // Strategy 1: Batch ID (Primary)
            if (currentBatchId && currentBatchId !== 'pending-time-window') {
                params.batch_id = currentBatchId;
            } else {
                // Strategy 2: Time Window (Fallback/Robustness)
                params.tool_name = 'Instagram Profile Scraper';
                params.created_after = startTimeRef.current;
            }

            // Fetch leads
            const data = await api.getLeads(params);

            if (data && data.data && data.data.length > 0) {
                setBatchLeads(data.data);
            } else {
                // Hybrid Check: If ID based returned nothing, try time window as backup
                if (currentBatchId && currentBatchId !== 'pending-time-window' && data.data.length === 0) {
                    const backupParams = {
                        tool_name: 'Instagram Profile Scraper',
                        created_after: startTimeRef.current,
                        limit: 100
                    };
                    const backupData = await api.getLeads(backupParams);
                    if (backupData && backupData.data && backupData.data.length > 0) {
                        setBatchLeads(backupData.data);
                    }
                }
            }
        } catch (err) {
            console.error("Error fetching batch results:", err);
        } finally {
            setFetchingResults(false);
        }
    };

    // Auto-poll when batchId is set, until results are found or timeout?
    // Simple version: Poll every 3s for 30s.
    useEffect(() => {
        if (!startTimeRef.current) return;

        let attempts = 0;
        const maxAttempts = 60; // 5 minutes (60 * 5s)

        const poll = async () => {
            if (attempts >= maxAttempts) return;

            try {
                await fetchBatchResults();
            } catch (e) {
                console.error(e);
            }

            attempts++;
            pollTimeout.current = setTimeout(poll, 5000);
        };

        poll();

        return () => clearTimeout(pollTimeout.current);
    }, [currentBatchId]); // Trigger polling start when ID is set (pending or real)


    const instagramColumns = [
        {
            header: 'ID',
            accessor: 'id',
            className: 'w-[30px] truncate',
            render: (row) => <span title={row.id}>{row.id}</span>
        },
        {
            header: 'Username',
            accessor: 'instagram_username',
            className: 'w-[120px] truncate',
            render: (row) => <span title={row.instagram_username}>{row.instagram_username}</span>
        },
        {
            header: 'Followers',
            accessor: 'instagram_followers',
            className: 'w-[100px] truncate',
            render: (row) => <span title={row.instagram_followers}>{row.instagram_followers}</span>
        },
        {
            header: 'Profile',
            accessor: 'instagram_profile_url',
            className: 'w-[200px] truncate text-blue-600 hover:underline',
            render: (row) => (
                <a href={row.instagram_profile_url} target="_blank" rel="noopener noreferrer">
                    {row.instagram_profile_url}
                </a>
            )
        },
        {
            header: 'Description',
            accessor: 'instagram_description',
            className: 'w-[200px] truncate',
            render: (row) => <span title={row.instagram_description}>{row.instagram_description}</span>
        }
    ];

    return (
        <Card title="Instagram Profile Scraper" className="h-full flex flex-col">
            <div className="flex items-center gap-2 mb-4 text-slate-500 text-sm">
                <Instagram size={16} />
                <span>Scrape public profile data. results appear below.</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mb-6">
                <div>
                    <label className="block text-sm font-medium text-slate-700 mb-1">Username or URL</label>
                    <input
                        type="text"
                        required
                        value={formData.username}
                        onChange={e => setFormData({ ...formData, username: e.target.value })}
                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-brand-blue focus:border-transparent outline-none"
                        placeholder="@username or https://instagram.com/..."
                    />
                </div>

                <button
                    type="submit"
                    disabled={loading}
                    className={`w-full py-2 px-4 bg-brand-pink text-white font-semibold rounded-lg hover:bg-pink-700 transition-colors ${loading ? 'opacity-75 cursor-not-allowed' : ''}`}
                    style={{ backgroundColor: '#E1306C' }}
                >
                    {loading ? (
                        <span className="flex items-center justify-center gap-2">
                            <Loader2 className="animate-spin" size={16} /> Processing...
                        </span>
                    ) : 'Run Scraper'}
                </button>
            </form>

            {toast && (
                <div className={`mb-4 p-3 rounded-lg text-sm flex items-center gap-2 ${toast.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                    {toast.type === 'error' && <AlertTriangle size={16} />}
                    {toast.type === 'success' && <CheckCircle size={16} />}
                    {toast.message}
                </div>
            )}

            {/* Batch Results Section */}
            {(currentBatchId || batchLeads.length > 0) && (
                <div className="flex-1 flex flex-col min-h-0 border-t border-slate-100 pt-4">
                    <div className="flex items-center justify-between mb-2">
                        <h3 className="font-semibold text-slate-800 flex items-center gap-2">
                            Current Batch Results
                            <span className="text-xs font-normal text-slate-400">({batchLeads.length})</span>
                        </h3>
                        {currentBatchId && (
                            <button
                                onClick={fetchBatchResults}
                                className="p-1 hover:bg-slate-100 rounded-full text-slate-500 transition-transform active:scale-95"
                                title="Refresh Results"
                            >
                                <RefreshCw size={14} className={fetchingResults ? "animate-spin" : ""} />
                            </button>
                        )}
                    </div>

                    <div className="flex-1 overflow-hidden border border-slate-200 rounded-lg bg-white">
                        {batchLeads.length === 0 ? (
                            <div className="h-32 flex flex-col items-center justify-center text-slate-400 text-sm">
                                <Loader2 className="animate-spin mb-2" size={20} />
                                <span>Waiting for results...</span>
                            </div>
                        ) : (
                            <Table
                                columns={instagramColumns}
                                data={batchLeads}
                                loading={fetchingResults}
                                onRowClick={() => { }}
                                rowHeightClass="h-[10px]" // Compact
                                containerClassName="h-full overflow-y-auto"
                            />
                        )}
                    </div>
                </div>
            )}
        </Card>
    );
};

export default InstagramTool;
