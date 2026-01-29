import React from 'react';
import { Phone, Mail, MapPin } from 'lucide-react';

const LeadCard = ({ lead, onClick }) => {
    const getInitials = (name) => name ? name.substring(0, 2).toUpperCase() : '??';

    // Color code based on category or status
    const getBadgeColor = (status) => {
        switch (status) {
            case 'New Lead': return 'bg-blue-100 text-blue-700';
            case 'Called': return 'bg-yellow-100 text-yellow-700';
            case 'Email Sent': return 'bg-purple-100 text-purple-700';
            case 'Follow Up': return 'bg-orange-100 text-orange-700';
            default: return 'bg-slate-100 text-slate-600';
        }
    };

    return (
        <div
            onClick={onClick}
            className="min-w-[280px] p-4 bg-white rounded-xl shadow-sm border border-slate-100 hover:shadow-md transition-all cursor-pointer flex flex-col gap-3 group"
        >
            <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-blue to-purple-500 text-white flex items-center justify-center font-bold text-sm shadow-sm group-hover:scale-110 transition-transform">
                        {getInitials(lead.name)}
                    </div>
                    <div>
                        <h3 className="font-semibold text-slate-900 truncate w-32" title={lead.name}>{lead.name}</h3>
                        <p className="text-xs text-slate-500 truncate w-32">{lead.title || 'No Title'}</p>
                    </div>
                </div>
                <span className={`text-[10px] px-2 py-1 rounded-full font-medium ${getBadgeColor(lead.status)}`}>
                    {lead.status || 'New'}
                </span>
            </div>

            <div className="space-y-1">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                    <MapPin size={12} className="text-slate-400" />
                    <span className="truncate">{lead.city}, {lead.state}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Phone size={12} className="text-slate-400" />
                    <span className="truncate font-mono">{lead.phone}</span>
                </div>
                <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Mail size={12} className="text-slate-400" />
                    <span className="truncate">{lead.email}</span>
                </div>
            </div>

            <div className="mt-auto pt-2 border-t border-slate-50 flex justify-between items-center">
                <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{lead.category || 'General'}</span>
                <span className="text-[10px] text-brand-blue group-hover:underline">View Details →</span>
            </div>
        </div>
    );
};

export default LeadCard;
