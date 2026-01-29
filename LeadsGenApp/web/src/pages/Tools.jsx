import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { History, Search, ArrowRight, Calendar, MapPin, Instagram } from 'lucide-react';
import { api } from '../services/api';
import Card from '../components/Card';
import Badge from '../components/ui/Badge';

const Tools = () => {
    const navigate = useNavigate();
    const [history, setHistory] = useState([]);
    const [loading, setLoading] = useState(true);

    const tools = [
        {
            id: 'geo-lead-finder',
            name: 'Location-Based Lead Finder',
            description: 'Find B2B leads by industry and location.',
            icon: MapPin,
            color: 'text-blue-500',
            bgColor: 'bg-blue-50',
            path: '/tools/geo-lead-finder',
            status: 'active'
        },
        {
            id: 'instagram-audience-finder',
            name: 'Instagram Audience Finder',
            description: 'Scrape profiles and contact info from Instagram.',
            icon: Instagram,
            color: 'text-pink-600',
            bgColor: 'bg-pink-50',
            path: '/tools/instagram-audience-finder',
            status: 'active'
        }
    ];

    useEffect(() => {
        const fetchHistory = async () => {
            try {
                const data = await api.getSearchHistory();
                setHistory(data);
            } catch (err) {
                console.error("Failed to load history", err);
            } finally {
                setLoading(false);
            }
        };
        fetchHistory();
    }, []);

    const handleHistoryClick = (params) => {
        const query = new URLSearchParams(params).toString();
        navigate(`/leads?${query}`);
    };

    return (
        <div className="space-y-8">
            {/* Tool Library Section (Restored) */}
            <div className="space-y-6">
                <div>
                    <h2 className="text-2xl font-bold text-slate-900">Tools Library</h2>
                    <p className="text-slate-500">Select a tool to launch its dashboard.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {tools.map((tool) => (
                        <Link key={tool.id} to={tool.path} className="block group">
                            <Card className="h-full transition-all duration-300 hover:shadow-lg hover:border-brand-blue/30 border border-transparent">
                                <div className="flex justify-between items-start mb-4">
                                    <div className={`p-3 rounded-lg ${tool.bgColor} ${tool.color} group-hover:scale-110 transition-transform`}>
                                        <tool.icon size={24} />
                                    </div>
                                    <Badge variant="success">Active</Badge>
                                </div>

                                <h3 className="text-lg font-bold text-slate-800 mb-2 group-hover:text-brand-blue transition-colors">
                                    {tool.name}
                                </h3>
                                <p className="text-slate-500 text-sm mb-6">
                                    {tool.description}
                                </p>

                                <div className="flex items-center text-sm font-medium text-brand-blue group-hover:translate-x-1 transition-transform">
                                    Launch Tool <ArrowRight size={16} className="ml-1" />
                                </div>
                            </Card>
                        </Link>
                    ))}
                </div>
            </div>

            {/* Search History Section (Appended) */}
            <div className="space-y-4">
                <div className="flex justify-between items-center border-t border-slate-200 pt-8">
                    <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                        <History size={20} className="text-slate-400" />
                        Search History
                    </h2>
                </div>

                <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    {loading ? (
                        <div className="p-8 text-center text-slate-500">Loading history...</div>
                    ) : history.length === 0 ? (
                        <div className="p-12 text-center text-slate-400">
                            <Search size={48} className="mx-auto mb-4 opacity-20" />
                            <p>No search history found.</p>
                        </div>
                    ) : (
                        <div className="divide-y divide-slate-100">
                            {history.map((item) => (
                                <div
                                    key={item.id}
                                    onClick={() => handleHistoryClick(item.params)}
                                    className="p-4 hover:bg-slate-50 cursor-pointer transition-colors group flex items-center justify-between"
                                >
                                    <div className="space-y-1">
                                        <div className="flex items-center gap-2">
                                            <span className="font-medium text-slate-900 capitalize">
                                                {item.params.tool_name || 'General Search'}
                                            </span>
                                            {item.params.country && (
                                                <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">
                                                    {item.params.country}
                                                </span>
                                            )}
                                            {item.params.search && (
                                                <span className="text-xs bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full border border-blue-100">
                                                    "{item.params.search}"
                                                </span>
                                            )}
                                        </div>
                                        <div className="text-xs text-slate-500 flex items-center gap-3">
                                            <span className="flex items-center gap-1">
                                                <Calendar size={12} />
                                                {new Date(item.timestamp).toLocaleString()}
                                            </span>
                                            <span>•</span>
                                            <span>{item.lead_count} results found</span>
                                        </div>
                                    </div>
                                    <ArrowRight size={16} className="text-slate-300 group-hover:text-brand-blue transition-colors" />
                                </div>
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Tools;
