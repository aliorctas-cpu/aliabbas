import React, { useState, useEffect } from 'react';
import { X, Save, Send, MapPin, Globe, Phone, Mail, Star, Activity, User, Briefcase, Hash, Clock, MessageSquare, Plus } from 'lucide-react';
import Button from './ui/Button';
import { api } from '../services/api';
import { useToast } from './ui/Toast';

const Section = ({ title, children, icon: Icon }) => (
    <div className="mb-6">
        <h4 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-2 mb-3 flex items-center gap-2">
            {Icon && <Icon size={16} className="text-brand-blue" />}
            {title}
        </h4>
        <div className="grid grid-cols-1 gap-2">
            {children}
        </div>
    </div>
);

const Field = ({ label, value, fullWidth = false }) => (
    <div className={`${fullWidth ? 'col-span-full' : ''}`}>
        <span className="text-xs font-medium text-slate-500 uppercase tracking-wide block mb-0.5">{label}</span>
        <div className="text-sm text-slate-800 break-words font-medium">
            {value || <span className="text-slate-300 italic">Not specified</span>}
        </div>
    </div>
);

const LeadDetailsModal = ({ lead, onClose, onUpdate }) => {
    const { addToast } = useToast();
    if (!lead) return null;

    const [status, setStatus] = useState(lead.status || 'New Lead');
    const [followUpDate, setFollowUpDate] = useState(lead.follow_up_date || '');
    const [followUpTime, setFollowUpTime] = useState(lead.follow_up_time || '');

    const [emailData, setEmailData] = useState({
        subject: lead.email_subject || '',
        body: lead.email_body || ''
    });

    const [comments, setComments] = useState([]);
    const [newComment, setNewComment] = useState('');
    const [isLoadingComments, setIsLoadingComments] = useState(false);
    const [isSavingStatus, setIsSavingStatus] = useState(false);
    const [isSendingEmail, setIsSendingEmail] = useState(false);

    const socialLinks = typeof lead.social_links === 'string' ? JSON.parse(lead.social_links || '{}') : (lead.social_links || {});

    // Fetch Comments on Mount
    useEffect(() => {
        const loadComments = async () => {
            setIsLoadingComments(true);
            try {
                const data = await api.getComments(lead.id);
                setComments(data);
            } catch (err) {
                console.error("Failed to load comments", err);
            } finally {
                setIsLoadingComments(false);
            }
        };
        loadComments();
    }, [lead.id]);

    const handleSaveStatus = async () => {
        setIsSavingStatus(true);
        try {
            if (status === 'Follow Up' && (!followUpDate || !followUpTime)) {
                addToast({ type: 'error', title: 'Error', message: 'Follow-up date and time are required.' });
                return;
            }

            await api.updateLeadStatus(lead.id, {
                status,
                follow_up_date: status === 'Follow Up' ? followUpDate : null,
                follow_up_time: status === 'Follow Up' ? followUpTime : null
            });

            addToast({ type: 'success', title: 'Saved', message: 'Status updated successfully.' });
            if (onUpdate) onUpdate({ id: lead.id, status, follow_up_date: followUpDate, follow_up_time: followUpTime });
        } catch (e) {
            addToast({ type: 'error', title: 'Error', message: 'Failed to update status.' });
        } finally {
            setIsSavingStatus(false);
        }
    };

    const handleAddComment = async () => {
        if (!newComment.trim()) return;
        try {
            const comment = await api.addComment(lead.id, newComment);
            setComments([comment, ...comments]);
            setNewComment('');
            addToast({ type: 'success', title: 'Added', message: 'Comment added.' });
        } catch (e) {
            addToast({ type: 'error', title: 'Error', message: 'Failed to add comment.' });
        }
    };

    const handleSendEmail = async () => {
        setIsSendingEmail(true);
        try {
            // Save drafts first
            await api.updateLeadEmailContent(lead.id, {
                email_subject: emailData.subject,
                email_body: emailData.body
            });

            const res = await api.sendEmail(lead.id);
            addToast({ type: 'success', title: 'Email Sent', message: 'Email webhook triggered.' });

            // Update status locally if changed
            if (res.new_status && onUpdate) {
                setStatus(res.new_status);
                onUpdate({ id: lead.id, status: res.new_status });
            }
        } catch (e) {
            addToast({ type: 'error', title: 'Error', message: 'Failed to send email.' });
        } finally {
            setIsSendingEmail(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-xl shadow-2xl w-full max-w-5xl h-[90vh] flex flex-col border border-slate-200 overflow-hidden">

                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-100 flex justify-between items-start bg-slate-50/50 shrink-0">
                    <div>
                        <h2 className="text-xl font-bold text-slate-900 leading-tight">{lead.name || 'Unnamed Lead'}</h2>
                        <div className="flex items-center gap-2 mt-1">
                            <span className="text-xs text-slate-500">{lead.country} • {lead.city}</span>
                        </div>
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-1 hover:bg-slate-100 rounded-lg transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-hidden flex flex-col md:flex-row">

                    {/* Left Column: Read-Only Data (Scrollable) */}
                    <div className="md:w-1/2 overflow-y-auto p-6 border-r border-slate-100 bg-white">

                        {(lead.instagram_username || lead.instagram_description) && (
                            <Section title="Instagram Details" icon={Hash}>
                                <div className="grid grid-cols-2 gap-4">
                                    <Field label="Username" value={lead.instagram_username} />
                                    <Field label="Followers" value={lead.instagram_followers} />
                                    <Field label="Profile URL" value={<a href={lead.instagram_profile_url} target="_blank" rel="noreferrer" className="text-blue-600 hover:underline">View Profile</a>} fullWidth />
                                    <Field label="Bio" value={lead.instagram_description} fullWidth />
                                </div>
                            </Section>
                        )}

                        <Section title="Basic Info" icon={User}>
                            <div className="grid grid-cols-2 gap-4">
                                <Field label="Category" value={lead.category || lead.industry} />
                                <Field label="Title" value={lead.title} />
                            </div>
                        </Section>

                        <Section title="Location" icon={MapPin}>
                            <div className="grid grid-cols-3 gap-4">
                                <Field label="State" value={lead.state} />
                                <Field label="City" value={lead.city} />
                                <Field label="Street" value={lead.street} />
                            </div>
                        </Section>

                        <Section title="Contact Details" icon={Phone}>
                            <div className="space-y-3">
                                <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                                    <Mail size={16} className="text-slate-400" />
                                    <span className="text-sm font-medium select-all">{lead.email || 'No Email'}</span>
                                </div>
                                <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                                    <Globe size={16} className="text-slate-400" />
                                    <a href={lead.website} target="_blank" rel="noreferrer" className="text-sm font-medium text-blue-600 hover:underline truncate">{lead.website || 'No Website'}</a>
                                </div>
                                <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                                    <Phone size={16} className="text-slate-400" />
                                    <span className="text-sm font-medium select-all">{lead.phone || 'No Phone'}</span>
                                </div>

                                {(lead.email_body || lead.email_subject) && (
                                    <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 space-y-1">
                                        <div className="text-xs font-bold text-slate-500 uppercase">Sheet Email Template</div>
                                        <div className="text-xs font-semibold text-slate-800">Sub: {lead.email_subject}</div>
                                        <div className="text-xs text-slate-600 italic border-l-2 border-slate-300 pl-2 mt-1">
                                            {lead.email_body ? (lead.email_body.length > 200 ? lead.email_body.substring(0, 200) + '...' : lead.email_body) : 'No body content'}
                                        </div>
                                    </div>
                                )}
                            </div>
                        </Section>

                        <Section title="Social Profiles" icon={Hash}>
                            <div className="flex flex-wrap gap-2">
                                {Object.entries(socialLinks).map(([platform, url]) => (
                                    url ? (
                                        <a key={platform} href={url} target="_blank" rel="noreferrer" className="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-full text-xs font-semibold capitalize transition-colors">
                                            {platform}
                                        </a>
                                    ) : null
                                ))}
                                {Object.keys(socialLinks).length === 0 && <span className="text-slate-400 text-xs italic">No profiles linked</span>}
                            </div>
                        </Section>

                        <Section title="Metrics & Analysis" icon={Activity}>
                            <div className="grid grid-cols-2 gap-4 mb-4">
                                <div className="bg-amber-50 rounded-lg p-3 border border-amber-100">
                                    <div className="text-xs text-amber-600 font-bold uppercase mb-1">Rating</div>
                                    <div className="flex items-center gap-1 font-bold text-amber-900 text-lg">
                                        {lead.rating || '-'} <Star size={14} className="fill-amber-500 text-amber-500" />
                                    </div>
                                </div>
                                <div className="bg-slate-50 rounded-lg p-3 border border-slate-100">
                                    <div className="text-xs text-slate-500 font-bold uppercase mb-1">Reviews</div>
                                    <div className="font-bold text-slate-900 text-lg">{lead.reviews || '0'}</div>
                                </div>
                            </div>
                            <div className="bg-indigo-50 p-4 rounded-xl border border-indigo-100">
                                <h5 className="text-xs font-bold text-indigo-800 uppercase mb-2 flex items-center gap-1"><Briefcase size={14} /> Business Analysis</h5>
                                <p className="text-sm text-indigo-900 leading-relaxed italic">
                                    "{lead.business_analysis || 'No analysis available yet.'}"
                                </p>
                            </div>
                        </Section>
                    </div>

                    {/* Right Column: Editable App Data */}
                    <div className="md:w-1/2 flex flex-col h-full bg-slate-50/50">
                        {/* Upper: Workflow */}
                        <div className="p-6 border-b border-slate-200 overflow-y-auto">
                            <Section title="Workflow Status" icon={Clock}>
                                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-4">
                                    <div>
                                        <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Current Status</label>
                                        <select
                                            value={status}
                                            onChange={(e) => setStatus(e.target.value)}
                                            className="w-full text-sm border-slate-200 rounded-lg focus:ring-brand-blue"
                                        >
                                            <option value="New Lead">New Lead</option>
                                            <option value="Called">Called</option>
                                            <option value="Email Sent">Email Sent</option>
                                            <option value="Called + Email Sent">Called + Email Sent</option>
                                            <option value="Follow Up">Follow Up</option>
                                            <option value="Not Interested">Not Interested</option>
                                        </select>
                                    </div>

                                    {status === 'Follow Up' && (
                                        <div className="grid grid-cols-2 gap-4 pt-2 border-t border-slate-100">
                                            <div>
                                                <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Date <span className="text-red-500">*</span></label>
                                                <input
                                                    type="date"
                                                    value={followUpDate}
                                                    onChange={(e) => setFollowUpDate(e.target.value)}
                                                    className="w-full text-sm border-slate-200 rounded-lg"
                                                />
                                            </div>
                                            <div>
                                                <label className="text-xs font-semibold text-slate-500 uppercase mb-1 block">Time <span className="text-red-500">*</span></label>
                                                <input
                                                    type="time"
                                                    value={followUpTime}
                                                    onChange={(e) => setFollowUpTime(e.target.value)}
                                                    className="w-full text-sm border-slate-200 rounded-lg"
                                                />
                                            </div>
                                        </div>
                                    )}

                                    <div className="flex justify-end pt-2">
                                        <Button size="sm" onClick={handleSaveStatus} isLoading={isSavingStatus}>
                                            <Save size={14} className="mr-1" /> Update Status
                                        </Button>
                                    </div>
                                </div>
                            </Section>

                            <Section title="Email Composer" icon={Send}>
                                <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm space-y-3">
                                    <input
                                        className="w-full text-sm font-medium border-b border-slate-100 pb-2 focus:outline-none focus:border-brand-blue"
                                        value={emailData.subject}
                                        onChange={(e) => setEmailData({ ...emailData, subject: e.target.value })}
                                        placeholder="Subject Line"
                                    />
                                    <textarea
                                        className="w-full text-sm text-slate-600 focus:outline-none min-h-[100px] resize-y"
                                        value={emailData.body}
                                        onChange={(e) => setEmailData({ ...emailData, body: e.target.value })}
                                        placeholder="Write your email here..."
                                    />
                                    <div className="flex justify-between items-center pt-2 border-t border-slate-100">
                                        <span className="text-xs text-slate-400">Will trigger n8n webhook</span>
                                        <Button size="sm" variant="primary" onClick={handleSendEmail} isLoading={isSendingEmail}>
                                            <Send size={14} className="mr-1" /> Send Now
                                        </Button>
                                    </div>
                                </div>
                            </Section>
                        </div>

                        {/* Lower: Comments (Flex Grow) */}
                        <div className="flex-1 overflow-hidden flex flex-col bg-white">
                            <div className="px-6 py-3 border-b border-slate-100 bg-slate-50 flex items-center justify-between">
                                <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                                    <MessageSquare size={16} className="text-brand-blue" /> Comments
                                </h4>
                                <span className="text-xs text-slate-500">{comments.length} comments</span>
                            </div>

                            <div className="flex-1 overflow-y-auto p-4 space-y-4">
                                {isLoadingComments ? (
                                    <div className="text-center text-slate-400 py-4">Loading comments...</div>
                                ) : comments.length === 0 ? (
                                    <div className="text-center text-slate-400 py-4 text-sm italic">No comments yet.</div>
                                ) : (
                                    comments.map(comment => (
                                        <div key={comment.id} className="bg-slate-50 p-3 rounded-lg border border-slate-100">
                                            <div className="flex justify-between items-start mb-1">
                                                <span className="text-xs font-bold text-slate-700">{comment.user_name || 'User'}</span>
                                                <span className="text-[10px] text-slate-400">{new Date(comment.timestamp).toLocaleString()}</span>
                                            </div>
                                            <p className="text-sm text-slate-600 whitespace-pre-wrap">{comment.message}</p>
                                        </div>
                                    ))
                                )}
                            </div>

                            <div className="p-4 border-t border-slate-100 bg-slate-50">
                                <div className="flex gap-2">
                                    <input
                                        type="text"
                                        className="flex-1 text-sm border-slate-200 rounded-lg focus:ring-brand-blue"
                                        placeholder="Add a note..."
                                        value={newComment}
                                        onChange={(e) => setNewComment(e.target.value)}
                                        onKeyDown={(e) => e.key === 'Enter' && handleAddComment()}
                                    />
                                    <Button size="sm" onClick={handleAddComment} disabled={!newComment.trim()}>
                                        <Plus size={16} />
                                    </Button>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default LeadDetailsModal;
