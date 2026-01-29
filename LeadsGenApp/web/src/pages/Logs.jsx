import React, { useState, useEffect } from 'react';
import Table from '../components/Table';

const Logs = () => {
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchLogs = async () => {
            try {
                const token = localStorage.getItem('token');
                const res = await fetch('http://localhost:3000/logs', {
                    headers: { 'Authorization': `Bearer ${token}` }
                });
                if (res.ok) {
                    const data = await res.json();
                    setLogs(data);
                }
            } catch (err) {
                console.error("Failed to fetch logs", err);
            } finally {
                setLoading(false);
            }
        };
        fetchLogs();
    }, []);

    const columns = [
        { header: 'ID', accessor: 'id' },
        { header: 'Level', render: () => <span className="text-xs font-bold px-2 py-1 bg-slate-100 rounded text-slate-600">INFO</span> },
        { header: 'Tool', accessor: 'tool_name' },
        { header: 'Message', accessor: 'message' },
        {
            header: 'Timestamp',
            render: (row) => <span className="text-slate-500 text-xs font-mono">{new Date(row.timestamp).toISOString()}</span>
        }
    ];

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h3 className="text-lg font-semibold text-brand-dark">Execution Logs</h3>
                <p className="text-sm text-slate-500">History of your tool activity.</p>
            </div>
            <Table columns={columns} data={logs} loading={loading} />
        </div>
    );
};

export default Logs;
