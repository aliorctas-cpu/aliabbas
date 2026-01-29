const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

console.log("=== TIMESTAMP AUDIT ===");

db.all(`SELECT date(timestamp, 'localtime') as date_str, COUNT(*) as count FROM leads GROUP BY date_str ORDER BY date_str DESC LIMIT 10`, (err, rows) => {
    if (err) console.error(err);
    else {
        console.table(rows);
    }
    db.close();
});
