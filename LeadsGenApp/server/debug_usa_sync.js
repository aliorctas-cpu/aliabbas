const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

console.log("=== USA LEADS DIAGNOSTIC ===");

db.serialize(() => {
    // 1. Count by Source Tab
    db.all("SELECT source_tab, COUNT(*) as c FROM leads GROUP BY source_tab", (err, rows) => {
        if (err) console.error(err);
        else {
            console.log("\nCounts by Source Tab:");
            console.table(rows);
        }
    });

    // 2. Count by Country
    db.all("SELECT country, COUNT(*) as c FROM leads GROUP BY country", (err, rows) => {
        if (err) console.error(err);
        else {
            console.log("\nCounts by Country:");
            console.table(rows);
        }
    });

    // 3. Inspect a few 'USA' rows if they exist
    db.all("SELECT id, name, email, tool_name, country, source_tab FROM leads WHERE source_tab = 'USA' OR country = 'USA' LIMIT 5", (err, rows) => {
        if (err) console.error(err);
        else {
            console.log("\nSample USA Rows:");
            console.table(rows);
        }
    });
});

setTimeout(() => db.close(), 2000);
