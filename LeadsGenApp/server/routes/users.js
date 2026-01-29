const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const db = require('../db');
const { authenticateToken, authorizeRole } = require('../middleware/auth');

// List all users (Admin only)
router.get('/', authenticateToken, authorizeRole(['admin']), (req, res) => {
    db.all("SELECT id, name, email, role, created_at FROM users", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// Create User (Admin only)
router.post('/', authenticateToken, authorizeRole(['admin']), (req, res) => {
    const { name, email, password, role } = req.body;

    // Simple validation
    if (!name || !email || !password) return res.status(400).json({ error: 'Missing fields' });

    // Password complexity check
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d\w\W]{8,}$/;
    if (!passwordRegex.test(password)) {
        return res.status(400).json({ error: 'Password too weak. Must be 8+ chars with uppercase, lowercase, and number.' });
    }

    bcrypt.hash(password, 10, (err, hash) => {
        if (err) return res.status(500).json({ error: 'Encryption error' });

        db.run(`INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`,
            [name, email, hash, role || 'user'],
            function (err) {
                if (err) {
                    if (err.message.includes('UNIQUE')) return res.status(400).json({ error: 'Email already exists' });
                    return res.status(500).json({ error: err.message });
                }
                res.json({ id: this.lastID, message: 'User created' });
            }
        );
    });
});

module.exports = router;
