const API_URL = 'http://localhost:3000';

const getHeaders = () => {
    const token = localStorage.getItem('token');
    return {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
    };
};

export const api = {
    // Auth
    login: async (credentials) => {
        const res = await fetch(`${API_URL}/auth/login`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(credentials)
        });
        return res.json();
    },

    // Leads
    getLeads: async (params = {}, signal) => {
        const query = new URLSearchParams(params).toString();
        const res = await fetch(`${API_URL}/leads?${query}`, { headers: getHeaders(), signal });
        return res.json();
    },

    getInstagramLeads: async (signal) => {
        const res = await fetch(`${API_URL}/leads/instagram-direct`, { headers: getHeaders(), signal });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to fetch');
        return data;
    },

    getLead: async (id) => {
        const res = await fetch(`${API_URL}/leads/${id}`, { headers: getHeaders() });
        return res.json();
    },

    syncLeads: async () => {
        const res = await fetch(`${API_URL}/leads/sync`, {
            method: 'POST',
            headers: getHeaders()
        });
        return res.json();
    },

    updateLeadStatus: async (id, data) => {
        const res = await fetch(`${API_URL}/leads/${id}/status`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data)
        });
        return res.json();
    },

    updateLeadEmailContent: async (id, data) => {
        const res = await fetch(`${API_URL}/leads/${id}/email-content`, {
            method: 'PATCH',
            headers: getHeaders(),
            body: JSON.stringify(data)
        });
        return res.json();
    },

    getComments: async (leadId) => {
        const res = await fetch(`${API_URL}/leads/${leadId}/comments`, { headers: getHeaders() });
        return res.json();
    },

    addComment: async (leadId, message) => {
        const res = await fetch(`${API_URL}/leads/${leadId}/comments`, {
            method: 'POST',
            headers: getHeaders(),
            body: JSON.stringify({ message })
        });
        return res.json();
    },

    sendEmail: async (leadId) => {
        const res = await fetch(`${API_URL}/leads/${leadId}/email`, {
            method: 'POST',
            headers: getHeaders()
        });
        return res.json();
    },

    // Tools
    getSearchHistory: async () => {
        const res = await fetch(`${API_URL}/tools/history`, { headers: getHeaders() });
        return res.json();
    },

    // Dashboard
    getDashboardStats: async (source = 'All') => {
        const query = new URLSearchParams({ source }).toString();
        const res = await fetch(`${API_URL}/dashboard/stats?${query}`, { headers: getHeaders() });
        return res.json();
    },

    getDashboardLeads: async (type, source = 'All') => {
        const query = new URLSearchParams({ type, source }).toString();
        const res = await fetch(`${API_URL}/dashboard/leads?${query}`, { headers: getHeaders() });
        return res.json();
    }
};
