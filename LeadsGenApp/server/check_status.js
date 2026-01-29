const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

db.all("SELECT DISTINCT status FROM leads", [], (err, rows) => {
    if (err) console.error(err);
    else console.log("Distinct Statuses:", rows.map(r => r.status));
    db.close();
});
