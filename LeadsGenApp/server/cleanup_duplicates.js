const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

console.log("=== REMOVING DUPLICATES ===");

db.serialize(() => {
    // 1. Dedupe by Instagram Username (Keep Highest ID)
    const sqlInsta = `
        DELETE FROM leads 
        WHERE id NOT IN (
            SELECT MAX(id) 
            FROM leads 
            GROUP BY instagram_username 
            HAVING instagram_username IS NOT NULL AND instagram_username != ''
        )
        AND source_tab = 'Instagram'
        AND instagram_username IS NOT NULL AND instagram_username != '';
    `;

    db.run(sqlInsta, function (err) {
        if (err) console.error("Instagram cleanup error:", err);
        else console.log(`Deleted ${this.changes} duplicate Instagram leads.`);
    });

    // 2. Dedupe by Email (Keep Highest ID)
    const sqlEmail = `
        DELETE FROM leads 
        WHERE id NOT IN (
            SELECT MAX(id) 
            FROM leads 
            GROUP BY email 
            HAVING email IS NOT NULL AND email != ''
        )
        AND email IS NOT NULL AND email != '';
    `;

    db.run(sqlEmail, function (err) {
        if (err) console.error("Email cleanup error:", err);
        else console.log(`Deleted ${this.changes} duplicate Email leads.`);
    });

    // 3. Dedupe by Phone (Keep Highest ID)
    const sqlPhone = `
     DELETE FROM leads 
     WHERE id NOT IN (
         SELECT MAX(id) 
         FROM leads 
         GROUP BY phone 
         HAVING phone IS NOT NULL AND phone != ''
     )
     AND phone IS NOT NULL AND phone != '';
 `;

    db.run(sqlPhone, function (err) {
        if (err) console.error("Phone cleanup error:", err);
        else console.log(`Deleted ${this.changes} duplicate Phone leads.`);
    });

    // Final Count
    db.get("SELECT COUNT(*) as total FROM leads", (err, row) => {
        console.log(`\nFinal unique row count: ${row ? row.total : '?'}`);
    });
});

setTimeout(() => db.close(), 3000);
