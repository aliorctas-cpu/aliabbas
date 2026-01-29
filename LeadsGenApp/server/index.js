const express = require('express');
const cors = require('cors');
const db = require('./db');
const leadsRoutes = require('./routes/leads');
const webhookRoutes = require('./routes/webhook');
const authRoutes = require('./routes/auth');
const usersRoutes = require('./routes/users');
const toolsRoutes = require('./routes/tools');
const dashboardRoutes = require('./routes/dashboard'); // New

const { authenticateToken, authorizeRole } = require('./middleware/auth');
const app = express();
const port = 3000;

app.use(cors());
app.use(express.json());

// Logger middleware
app.use((req, res, next) => {
    console.log(`${new Date().toISOString()} ${req.method} ${req.url}`);
    next();
});

app.get('/health', (req, res) => res.send('OK'));
app.use('/auth', authRoutes);
app.use('/users', usersRoutes);
app.use('/leads', leadsRoutes);
app.use('/webhook', webhookRoutes);
app.use('/tools', toolsRoutes);
app.use('/dashboard', dashboardRoutes); // New

app.get('/logs', authenticateToken, (req, res) => {
    const userId = req.user.id;
    const isAdmin = req.user.role === 'admin';

    let query = "SELECT * FROM logs ORDER BY timestamp DESC";
    let params = [];

    if (!isAdmin) {
        query = "SELECT * FROM logs WHERE user_id = ? ORDER BY timestamp DESC";
        params = [userId];
    }

    db.all(query, params, (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

const googleSheetsService = require('./services/googleSheetsService');

app.listen(port, async () => {
    console.log(`LeadForge Backend running on port ${port}`);
    try {
        await googleSheetsService.syncLeads();
    } catch (err) {
        console.error("Initial Sync Failed:", err);
    }
});
