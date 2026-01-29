const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

router.get('/', (req, res) => {
    const tools = [
        {
            id: 'location-based-leads',
            name: 'Location-Based Leads',
            description: 'Generate leads based on industry and location.',
            status: 'active'
        },
        {
            id: 'instagram-profile-scraper',
            name: 'Instagram Profile Scraper',
            description: 'Scrape public Instagram profile data.',
            status: 'active'
        }
    ];
    res.json(tools);
});

router.get('/history', authenticateToken, (req, res) => {
    // Fetch recent searches
    db.all(
        `SELECT * FROM search_history WHERE user_id = ? ORDER BY timestamp DESC LIMIT 20`,
        [req.user.id],
        (err, rows) => {
            if (err) return res.status(500).json({ error: err.message });

            // Parse the query_params JSON for frontend usage
            const history = rows.map(row => ({
                ...row,
                params: JSON.parse(row.query_params)
            }));

            res.json(history);
        }
    );
});

module.exports = router;
