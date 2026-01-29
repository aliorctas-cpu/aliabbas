const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const bcrypt = require('bcrypt');

const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) console.error('Error opening database', err);
    else console.log('Connected to SQLite database');
});

db.serialize(() => {
    // Leads Table - Strict Schema
    db.run(`CREATE TABLE IF NOT EXISTS leads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        unique_id TEXT UNIQUE,
        batch_id TEXT,
        tool_name TEXT,
        country TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        
        -- Sheet Data (Source of Truth)
        name TEXT,
        title TEXT,
        category TEXT, -- Industry
        industry TEXT, -- Redundant but safe
        state TEXT,
        city TEXT,
        street TEXT,
        website TEXT,
        phone TEXT,
        email TEXT, -- The actual email address (from 'email' or 'recipient_email')
        
        -- Rich Data
        rating TEXT,
        reviews TEXT,
        business_analysis TEXT,
        social_links TEXT, -- JSON string
        
        -- Email Construction(Editable in App, but initial source from sheet)
        email_subject TEXT,
        email_body TEXT,

        -- App-Only Data (Never overwritten by Sync)
        status TEXT DEFAULT 'New Lead', 
        follow_up_date DATETIME,
        follow_up_time TEXT,
        
        -- STRICT SOURCE TRACKING
        source_tab TEXT, 

        -- Instagram Specific
        instagram_username TEXT,
        instagram_followers TEXT,
        instagram_profile_url TEXT,
        instagram_description TEXT
    )`);

    // Comments Table (App Only)
    db.run(`CREATE TABLE IF NOT EXISTS comments (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        lead_id INTEGER,
        user_id INTEGER,
        message TEXT,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(lead_id) REFERENCES leads(id),
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    // Search History Table (Tools Section)
    db.run(`CREATE TABLE IF NOT EXISTS search_history (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        tool_id TEXT,
        query_params TEXT, -- JSON string of filters used
        lead_count INTEGER,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(user_id) REFERENCES users(id)
    )`);

    // Logs Table
    db.run(`CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        tool_name TEXT,
        message TEXT,
        user_id INTEGER,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )`);

    // Users Table
    db.run(`CREATE TABLE IF NOT EXISTS users (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT,
        email TEXT UNIQUE,
        password TEXT,
        role TEXT DEFAULT 'user',
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) return;
        seedAdmin();
    });

    // Indexes
    db.run(`CREATE INDEX IF NOT EXISTS idx_leads_timestamp ON leads(timestamp)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_leads_unique_id ON leads(unique_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_leads_email ON leads(email)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_leads_phone ON leads(phone)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_comments_lead_id ON comments(lead_id)`);
    db.run(`CREATE INDEX IF NOT EXISTS idx_search_history_user_id ON search_history(user_id)`);
});

function seedAdmin() {
    const adminEmail = 'admin@leadforge.com';
    db.get("SELECT id FROM users WHERE email = ?", [adminEmail], (err, row) => {
        if (!row) {
            const password = "AdminPassword123!";
            bcrypt.hash(password, 10, (err, hash) => {
                if (err) console.error("Error hashing password", err);
                else {
                    db.run(`INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`,
                        ['Admin User', adminEmail, hash, 'admin'],
                        (err) => {
                            if (err) console.error("Error creating admin", err);
                            else console.log("Default admin created: admin@leadforge.com");
                        }
                    );
                }
            });
        }
    });
}


module.exports = db;
