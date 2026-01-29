const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

console.log("=== DUPLICATE ANALYSIS ===");

db.serialize(() => {
    // 1. Instagram Duplicates by Username
    db.all(`SELECT instagram_username, COUNT(*) as c FROM leads 
            WHERE source_tab = 'Instagram' AND instagram_username IS NOT NULL AND instagram_username != '' 
            GROUP BY instagram_username HAVING c > 1 ORDER BY c DESC LIMIT 10`, (err, rows) => {
        if (err) console.error(err);
        else {
            console.log("\nTop Duplicate Instagram Usernames:");
            console.table(rows);
        }
    });

    // 2. Duplicates by Email (All Tabs)
    db.all(`SELECT email, COUNT(*) as c FROM leads 
            WHERE email IS NOT NULL AND email != '' 
            GROUP BY email HAVING c > 1 ORDER BY c DESC LIMIT 10`, (err, rows) => {
        if (err) console.error(err);
        else {
            console.log("\nTop Duplicate Emails:");
            console.table(rows);
        }
    });

    // 3. Duplicates by Phone (All Tabs)
    db.all(`SELECT phone, COUNT(*) as c FROM leads 
        WHERE phone IS NOT NULL AND phone != '' 
        GROUP BY phone HAVING c > 1 ORDER BY c DESC LIMIT 10`, (err, rows) => {
        if (err) console.error(err);
        else {
            console.log("\nTop Duplicate Phones:");
            console.table(rows);
        }
    });

    db.get("SELECT COUNT(*) as total FROM leads", (err, row) => {
        console.log(`\nTotal Rows currently: ${row.total}`);
    });
});

setTimeout(() => db.close(), 3000);
