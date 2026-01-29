const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// Helper to build source filter clause
const getSourceClause = (source) => {
    if (source === 'USA') return "source_tab = 'USA'";
    if (source === 'Canada') return "source_tab = 'Canada'";
    if (source === 'Instagram') return "source_tab = 'Instagram'";
    // Default ALL: strictly these 3 sources
    return "source_tab IN ('USA', 'Canada', 'Instagram')";
};

router.get('/stats', authenticateToken, (req, res) => {
    const { source } = req.query;
    const sourceClause = getSourceClause(source);

    const response = {
        total: 0,
        newToday: 0,
        emailsSent: 0,
        followUps: 0
    };

    // We will run queries in parallel using Promise.all
    const queries = [];

    // 1. Total Leads (STRICT: COUNT DISTINCT ID)
    queries.push(new Promise((resolve, reject) => {
        db.get(`SELECT COUNT(DISTINCT id) as count FROM leads WHERE ${sourceClause}`, [], (err, row) => {
            if (err) reject(err);
            else resolve({ key: 'total', value: row.count });
        });
    }));

    // 2. New Today (STRICT: COUNT DISTINCT ID, LOCALTIME)
    queries.push(new Promise((resolve, reject) => {
        db.get(`SELECT COUNT(DISTINCT id) as count FROM leads WHERE ${sourceClause} AND date(timestamp, 'localtime') = date('now', 'localtime')`, [], (err, row) => {
            if (err) reject(err);
            else resolve({ key: 'newToday', value: row.count });
        });
    }));

    // 3. Status Counts (STRICT: COUNT DISTINCT ID, EXACT MATCH)
    queries.push(new Promise((resolve, reject) => {
        db.all(`SELECT status, COUNT(DISTINCT id) as count FROM leads WHERE ${sourceClause} AND status IN ('Email Sent', 'Follow Up') GROUP BY status`, [], (err, rows) => {
            if (err) reject(err);
            else {
                let emails = 0;
                let followUps = 0;
                rows.forEach(r => {
                    if (r.status === 'Email Sent') emails += r.count;
                    if (r.status === 'Follow Up') followUps += r.count;
                });
                resolve({ key: 'statusCounts', value: { emails, followUps } });
            }
        });
    }));

    Promise.all(queries).then(results => {
        results.forEach(r => {
            if (r.key === 'statusCounts') {
                response.emailsSent = r.value.emails;
                response.followUps = r.value.followUps;
            } else {
                response[r.key] = r.value;
            }
        });
        res.json(response);
    }).catch(err => {
        console.error("Dashboard stats error:", err);
        res.status(500).json({ error: "Failed to calculate stats" });
    });
});

// Endpoint to fetch Drill-Down Leads (Isolated View)
router.get('/leads', authenticateToken, (req, res) => {
    const { source, type } = req.query;
    const sourceClause = getSourceClause(source);
    let typeClause = "";

    // Exact Logic Matching /stats
    if (type === 'newToday') {
        typeClause = "AND date(timestamp, 'localtime') = date('now', 'localtime')";
    } else if (type === 'emailsSent') {
        typeClause = "AND status = 'Email Sent'";
    } else if (type === 'followUps') {
        typeClause = "AND status = 'Follow Up'";
    }
    // 'total' implies no extra filter

    const query = `SELECT * FROM leads WHERE ${sourceClause} ${typeClause} ORDER BY timestamp DESC`;

    db.all(query, [], (err, rows) => {
        if (err) {
            console.error("Dashboard leads error:", err);
            res.status(500).json({ error: "Failed to fetch dashboard leads" });
        } else {
            res.json(rows);
        }
    });
});

module.exports = router;
