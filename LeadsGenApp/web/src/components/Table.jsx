import React, { useState } from 'react';
import { ArrowUpDown } from 'lucide-react';

const Table = ({ columns, data, loading, onRowClick }) => {
    const [sortConfig, setSortConfig] = useState({ key: null, direction: 'asc' });

    const handleSort = (key) => {
        let direction = 'asc';
        if (sortConfig.key === key && sortConfig.direction === 'asc') {
            direction = 'desc';
        }
        setSortConfig({ key, direction });
    };

    const sortedData = React.useMemo(() => {
        if (!sortConfig.key) return data;
        return [...data].sort((a, b) => {
            if (a[sortConfig.key] < b[sortConfig.key]) return sortConfig.direction === 'asc' ? -1 : 1;
            if (a[sortConfig.key] > b[sortConfig.key]) return sortConfig.direction === 'asc' ? 1 : -1;
            return 0;
        });
    }, [data, sortConfig]);

    return (
        <div className="bg-white scrollbar-hide overflow-hidden h-full flex flex-col">
            <div className="overflow-x-auto flex-1 h-full">
                <table className="w-full text-left text-sm text-slate-600 relative">
                    <thead className="bg-slate-50 border-b border-slate-200 font-medium text-slate-700 sticky top-0 z-10">
                        <tr>
                            {columns.map((col, idx) => (
                                <th
                                    key={idx}
                                    className={`px-6 py-4 whitespace-nowrap group ${col.accessor ? 'cursor-pointer hover:bg-slate-100' : ''}`}
                                    onClick={() => col.accessor && handleSort(col.accessor)}
                                >
                                    <div className="flex items-center gap-1">
                                        {col.header}
                                        {col.accessor && <ArrowUpDown size={12} className="text-slate-400 opacity-0 group-hover:opacity-100" />}
                                    </div>
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                        {loading ? (
                            <tr>
                                <td colSpan={columns.length} className="px-6 py-8 text-center text-slate-400">
                                    Loading data...
                                </td>
                            </tr>
                        ) : sortedData.length === 0 ? (
                            <tr>
                                <td colSpan={columns.length} className="px-6 py-8 text-center text-slate-400">
                                    No records found
                                </td>
                            </tr>
                        ) : (
                            sortedData.map((row, rIdx) => (
                                <tr
                                    key={rIdx}
                                    onClick={() => onRowClick && onRowClick(row)}
                                    className={`transition-all duration-150 border-l-4 border-transparent ${onRowClick ? 'cursor-pointer hover:bg-blue-50/50 hover:border-brand-blue' : 'hover:bg-slate-50'}`}
                                >
                                    {columns.map((col, cIdx) => (
                                        <td key={cIdx} className={`px-6 py-4 whitespace-nowrap ${col.className || ''}`}>
                                            {col.render ? col.render(row) : row[col.accessor]}
                                        </td>
                                    ))}
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
};

export default Table;
