const express = require('express');
const router = express.Router();
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { authenticateToken, SECRET_KEY } = require('../middleware/auth');

// Login
router.post('/login', (req, res) => {
    const { email, password } = req.body;
    db.get("SELECT * FROM users WHERE email = ?", [email], (err, user) => {
        if (err) return res.status(500).json({ error: err.message });
        if (!user) return res.status(401).json({ error: 'Invalid credentials' });

        bcrypt.compare(password, user.password, (err, result) => {
            if (result) {
                const token = jwt.sign({ id: user.id, email: user.email, role: user.role, name: user.name }, SECRET_KEY, { expiresIn: '8h' });
                res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role } });
            } else {
                res.status(401).json({ error: 'Invalid credentials' });
            }
        });
    });
});

// Public Registration
router.post('/register', (req, res) => {
    const { name, email, password } = req.body;

    // Validation
    if (!name || !email || !password) return res.status(400).json({ error: 'All fields are required' });

    // Password complexity
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)[a-zA-Z\d\w\W]{8,}$/;
    if (!passwordRegex.test(password)) {
        return res.status(400).json({ error: 'Password too weak. Must be 8+ chars with uppercase, lowercase, and number.' });
    }

    bcrypt.hash(password, 10, (err, hash) => {
        if (err) return res.status(500).json({ error: 'Encryption error' });

        db.run(`INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`,
            [name, email, hash, 'user'], // Default role is 'user'
            function (err) {
                if (err) {
                    if (err.message.includes('UNIQUE')) return res.status(400).json({ error: 'Email already exists' });
                    return res.status(500).json({ error: err.message });
                }
                res.json({ message: 'Account created successfully' });
            }
        );
    });
});

// Get User Profile
router.get('/me', authenticateToken, (req, res) => {
    // Return user info from token or db
    res.json(req.user);
});

// Placeholder for Password Reset Request
router.post('/forgot-password', (req, res) => {
    const { email } = req.body;
    // In a real app, send email with token. Here, just simulate success.
    res.json({ message: 'If user exists, a reset link has been sent.' });
});

module.exports = router;
