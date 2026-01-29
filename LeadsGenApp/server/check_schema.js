const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

console.log("Checking Schema for table LEADS...");
db.all("PRAGMA table_info(leads)", [], (err, rows) => {
    if (err) console.error(err);
    else {
        const columns = rows.map(r => r.name);
        console.log("Columns:", columns);
        console.log("Has 'id'?", columns.includes('id'));
        console.log("Has 'created_at'?", columns.includes('created_at'));
        console.log("Has 'timestamp'?", columns.includes('timestamp'));
    }
    db.close();
});
