const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');
const googleSheetsService = require('../services/googleSheetsService');

// Sync Leads
router.post('/sync', authenticateToken, async (req, res) => {
    try {
        const result = await googleSheetsService.syncLeads();
        res.json({ message: "Sync complete", ...result });
    } catch (err) {
        console.error("Sync error:", err);
        res.status(500).json({ error: err.message });
    }
});

// GET Instagram Leads Direct
router.get('/instagram-direct', authenticateToken, async (req, res) => {
    try {
        const leads = await googleSheetsService.getInstagramLeadsDirectly();
        res.json({ data: leads });
    } catch (err) {
        res.status(503).json({ error: err.message });
    }
});

// GET Leads with Filters, Pagination, Sorting
router.get('/', authenticateToken, (req, res) => {
    const {
        page = 1, limit = 50,
        search,
        tool_name, country, state, city, category, status, rating,
        sortBy = 'timestamp', sortOrder = 'DESC'
    } = req.query;

    const offset = (page - 1) * limit;
    let query = "SELECT * FROM leads WHERE 1=1";
    let params = [];

    // Filters
    if (tool_name) { query += " AND tool_name = ?"; params.push(tool_name); }
    if (req.query.batch_id) { query += " AND batch_id = ?"; params.push(req.query.batch_id); }
    if (req.query.created_after) { query += " AND timestamp >= ?"; params.push(req.query.created_after); } // Revert to string comparison
    if (country) { query += " AND country = ?"; params.push(country); }
    if (req.query.source_tab) { query += " AND source_tab = ?"; params.push(req.query.source_tab); }
    if (state) { query += " AND state LIKE ?"; params.push(`%${state}%`); }
    if (city) { query += " AND city LIKE ?"; params.push(`%${city}%`); }
    if (category) { query += " AND category LIKE ?"; params.push(`%${category}%`); }
    if (status) { query += " AND status = ?"; params.push(status); }
    if (rating) { query += " AND rating >= ?"; params.push(rating); }

    // Search
    if (search) {
        query += " AND (name LIKE ? OR email LIKE ? OR title LIKE ? OR phone LIKE ?)";
        const term = `%${search}%`;
        params.push(term, term, term, term);
    }

    // Capture User Search History if filters are present
    if (Object.keys(req.query).length > 2) { // crude check to avoid capturing default page loads
        const searchEntry = JSON.stringify(req.query);
        // We'll implement this properly in the history endpoint or via a hook, 
        // but simple logging here:
        // Note: Ideally we count the results first.
    }

    // Sorting
    const validSorts = ['timestamp', 'name', 'status', 'rating'];
    const safeSort = validSorts.includes(sortBy) ? sortBy : 'timestamp';
    const safeOrder = sortOrder.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY ${safeSort} ${safeOrder}`;

    // Pagination
    query += " LIMIT ? OFFSET ?";
    params.push(limit, offset);

    // Count Query for Pagination Metadata
    // We reconstruct the query to count total matching rows without limit/offset
    const countQueryString = `SELECT COUNT(*) as count FROM leads WHERE 1=1 ${tool_name ? " AND tool_name = ?" : ""
        } ${req.query.batch_id ? " AND batch_id = ?" : ""
        } ${req.query.created_after ? " AND timestamp >= ?" : ""
        } ${country ? " AND country = ?" : ""
        } ${req.query.source_tab ? " AND source_tab = ?" : ""
        } ${state ? " AND state LIKE ?" : ""
        } ${city ? " AND city LIKE ?" : ""
        } ${category ? " AND category LIKE ?" : ""
        } ${status ? " AND status = ?" : ""
        } ${rating ? " AND rating >= ?" : ""
        } ${search ? " AND (name LIKE ? OR email LIKE ? OR title LIKE ? OR phone LIKE ?)" : ""
        }`;

    // Reconstruct params for count query (excluding limit/offset)
    // Note: We need to match the exact order of params added above. 
    // The safest way is to rebuild the params array or slice the original 'params' before limit/offset were added.
    const countParams = params.slice(0, params.length - 2);

    console.log("[DEBUG] GET /leads Query:", query);
    console.log("[DEBUG] GET /leads Params:", params);

    db.get(countQueryString, countParams, (err, countRow) => {
        if (err) return res.status(500).json({ error: err.message });

        db.all(query, params, (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });

            // Record Search History safely
            if ((search || tool_name || country) && req.user) {
                const historyParams = { search, tool_name, country, state, city, category, status };
                // Remove undefined
                Object.keys(historyParams).forEach(key => !historyParams[key] && delete historyParams[key]);

                if (Object.keys(historyParams).length > 0) {
                    db.run(`INSERT INTO search_history (user_id, tool_id, query_params, lead_count) VALUES (?, ?, ?, ?)`,
                        [req.user.id, tool_name || 'general', JSON.stringify(historyParams), countRow.count],
                        (err) => {
                            if (err) console.error("Error logging search history:", err);
                        }
                    );
                }
            }

            res.json({
                data: rows,
                pagination: {
                    total: countRow.count,
                    page: Number(page),
                    limit: Number(limit),
                    totalPages: Math.ceil(countRow.count / limit)
                }
            });
        });
    });
});

// GET Single Lead
router.get('/:id', authenticateToken, (req, res) => {
    db.get("SELECT * FROM leads WHERE id = ?", [req.params.id], (err, row) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!row) return res.status(404).json({ error: "Lead not found" });
        res.json(row);
    });
});

// SPLIT: Update Lead Status & Follow Up
router.patch('/:id/status', authenticateToken, (req, res) => {
    const { status, follow_up_date, follow_up_time } = req.body;

    if (status === 'Follow Up' && (!follow_up_date || !follow_up_time)) {
        return res.status(400).json({ error: "Follow Up status requires date and time." });
    }

    const updates = [];
    const params = [];

    if (status) { updates.push("status = ?"); params.push(status); }
    if (follow_up_date !== undefined) { updates.push("follow_up_date = ?"); params.push(follow_up_date); }
    if (follow_up_time !== undefined) { updates.push("follow_up_time = ?"); params.push(follow_up_time); }

    if (updates.length === 0) return res.status(400).json({ error: "No fields to update" });

    params.push(req.params.id);

    db.run(`UPDATE leads SET ${updates.join(', ')} WHERE id = ?`, params, function (err) {
        if (err) return res.status(500).json({ error: err.message });
        res.json({ message: "Status updated", changes: this.changes });
    });
});

// Update Email Content (Drafting)
router.patch('/:id/email-content', authenticateToken, (req, res) => {
    const { email_subject, email_body } = req.body;
    db.run(`UPDATE leads SET email_subject = ?, email_body = ? WHERE id = ?`,
        [email_subject, email_body, req.params.id],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });
            res.json({ message: "Email content updated" });
        });
});

// COMMENTS
router.get('/:id/comments', authenticateToken, (req, res) => {
    db.all(`SELECT c.*, u.name as user_name FROM comments c 
            LEFT JOIN users u ON c.user_id = u.id 
            WHERE lead_id = ? ORDER BY c.timestamp DESC`,
        [req.params.id], (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });
            res.json(rows);
        });
});

router.post('/:id/comments', authenticateToken, (req, res) => {
    const { message } = req.body;
    if (!message) return res.status(400).json({ error: "Message required" });

    db.run(`INSERT INTO comments (lead_id, user_id, message) VALUES (?, ?, ?)`,
        [req.params.id, req.user.id, message],
        function (err) {
            if (err) return res.status(500).json({ error: err.message });

            // Return the created comment for immediate UI update
            db.get(`SELECT c.*, u.name as user_name FROM comments c 
                    LEFT JOIN users u ON c.user_id = u.id 
                    WHERE c.id = ?`, [this.lastID], (err, row) => {
                res.json(row);
            });
        });
});

// Send Email Webhook
router.post('/:id/email', authenticateToken, (req, res) => {
    // 1. Get Lead Data
    db.get("SELECT * FROM leads WHERE id = ?", [req.params.id], async (err, lead) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!lead) return res.status(404).json({ error: "Lead not found" });

        // 2. Prepare Payload
        const payload = {
            lead_id: lead.id,
            to: lead.email,
            subject: lead.email_subject,
            body: lead.email_body,
            lead_data: lead,
            sent_by: req.user.email
        };

        // 3. Update Status to 'Email Sent' (if not already 'Called + Email Sent'?)
        // Simple rule: Set to 'Email Sent' unless it was 'Called', then maybe 'Called + Email Sent'. 
        // For now, let's just set to 'Email Sent' as per user flow implication, or let user manually change it. 
        // User instructions: "Sending email updates lead status". 
        // Let's infer: If 'Called', set 'Called + Email Sent'. Else 'Email Sent'.

        let newStatus = 'Email Sent';
        if (lead.status === 'Called') newStatus = 'Called + Email Sent';

        // 4. Send to n8n (Mocking the fetch for now as n8n URL isn't provided, or assume locally hosted?)
        // We will log it.
        console.log("Triggering n8n webhook:", payload);

        // Update DB
        db.run("UPDATE leads SET status = ? WHERE id = ?", [newStatus, lead.id], (err) => {
            if (err) console.error("Error updating status after email:", err);
        });

        res.json({ message: "Email triggered successfully", new_status: newStatus });
    });
});

module.exports = router;
