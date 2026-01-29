const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

console.log("Starting migration...");

db.serialize(() => {
    // 1. Add source_tab column if not exists
    db.run(`ALTER TABLE leads ADD COLUMN source_tab TEXT`, (err) => {
        if (err && err.message.includes('duplicate column name')) {
            console.log("Column 'source_tab' already exists.");
        } else if (err) {
            console.error("Error adding column:", err);
        } else {
            console.log("Column 'source_tab' added.");
        }
    });

    // 2. Backfill Data
    console.log("Backfilling data...");

    // USA
    db.run(`UPDATE leads SET source_tab = 'USA' WHERE country = 'USA'`, function (err) {
        if (err) console.error("Error updating USA:", err);
        else console.log(`Updated ${this.changes} USA records.`);
    });

    // Canada
    db.run(`UPDATE leads SET source_tab = 'Canada' WHERE country = 'Canada'`, function (err) {
        if (err) console.error("Error updating Canada:", err);
        else console.log(`Updated ${this.changes} Canada records.`);
    });

    // Instagram
    db.run(`UPDATE leads SET source_tab = 'Instagram' WHERE tool_name = 'Instagram Profile Scraper'`, function (err) {
        if (err) console.error("Error updating Instagram:", err);
        else console.log(`Updated ${this.changes} Instagram records.`);
    });
});

// Close AFTER serialization ensures all tasks are enqueued
db.close((err) => {
    if (err) console.error("Error closing DB:", err);
    else console.log("Migration script finished.");
});
