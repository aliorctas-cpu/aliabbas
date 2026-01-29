import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, ArrowUpDown, Search } from 'lucide-react';
import Button from './Button';
import Input from './Input';



const Table = ({
    columns,
    data,
    loading,
    onRowClick,
    rowClassName,
    pagination, // { page, limit, total, totalPages }
    onPageChange,
    onSort,
    sortConfig, // { key, direction }
    containerClassName,
    rowHeightClass
}) => {

    return (
        <div className="space-y-4 flex flex-col h-full">
            {/* Table Area */}
            <div className={`flex-1 rounded-md border border-slate-200 overflow-hidden flex flex-col relative w-full ${containerClassName || ''}`}>
                <div className="w-full h-full">
                    <table className="w-full text-[10px] text-left table-fixed">
                        <thead className="bg-slate-50 text-slate-700 font-semibold border-b border-slate-200 sticky top-0 z-10">
                            <tr>
                                {columns.map((col, idx) => (
                                    <th
                                        key={idx}
                                        className={`px-1 py-0.5 cursor-pointer hover:bg-slate-100 transition-colors ${col.className || ''}`}
                                        onClick={() => col.accessor && onSort && onSort(col.accessor)}
                                        style={col.width ? { width: col.width } : {}}
                                    >
                                        <div className="flex items-center gap-2">
                                            {col.header}
                                            {col.accessor && onSort && (
                                                <div className="flex flex-col">
                                                    <ArrowUpDown className={`h-3 w-3 ${sortConfig?.key === col.accessor ? 'text-brand-blue' : 'text-slate-300'}`} />
                                                </div>
                                            )}
                                        </div>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                            {loading ? (
                                Array.from({ length: 10 }).map((_, i) => (
                                    <tr key={i} className={rowHeightClass || ''}>
                                        {columns.map((_, j) => (
                                            <td key={j} className="px-1 py-0.5">
                                                <div className="h-4 bg-slate-100 rounded animate-pulse" />
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : data && data.length > 0 ? (
                                data.map((row, i) => (
                                    <tr
                                        key={row.id || i}
                                        onClick={() => onRowClick && onRowClick(row)}
                                        className={`hover:bg-slate-50 transition-colors border-b border-slate-50 last:border-none ${rowHeightClass || ''} ${onRowClick ? 'cursor-pointer' : ''} ${rowClassName ? rowClassName(row) : ''}`}
                                    >
                                        {columns.map((col, j) => (
                                            <td key={j} className={`px-1 py-0.5 text-slate-600 ${col.className || ''}`}>
                                                {col.render ? col.render(row) : row[col.accessor]}
                                            </td>
                                        ))}
                                    </tr>
                                ))
                            ) : (
                                <tr>
                                    <td colSpan={columns.length} className="px-4 py-12 text-center text-slate-500">
                                        No results found.
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Pagination Controls */}
            {pagination && pagination.totalPages > 1 && (
                <div className="flex items-center justify-between px-2 bg-white pt-2 border-t border-slate-100">
                    <div className="text-sm text-slate-500">
                        Showing {(pagination.page - 1) * pagination.limit + 1} to {Math.min(pagination.page * pagination.limit, pagination.total)} of {pagination.total} entries
                    </div>
                    <div className="flex items-center gap-2">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onPageChange(1)}
                            disabled={pagination.page <= 1}
                        >
                            <ChevronsLeft className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onPageChange(Math.max(1, pagination.page - 1))}
                            disabled={pagination.page <= 1}
                        >
                            <ChevronLeft className="h-4 w-4" />
                        </Button>
                        <span className="text-sm text-slate-600 font-medium px-2">
                            Page {pagination.page} of {pagination.totalPages}
                        </span>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onPageChange(Math.min(pagination.totalPages, pagination.page + 1))}
                            disabled={pagination.page >= pagination.totalPages}
                        >
                            <ChevronRight className="h-4 w-4" />
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => onPageChange(pagination.totalPages)}
                            disabled={pagination.page >= pagination.totalPages}
                        >
                            <ChevronsRight className="h-4 w-4" />
                        </Button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Table;
