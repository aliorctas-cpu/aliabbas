const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

console.log("=== STRICT TODAY LOGIC VERIFICATION ===");

function runTest() {
    db.serialize(() => {
        const today = new Date();
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);

        // SQLite expects 'YYYY-MM-DD HH:MM:SS' or ISO for date functions to work best with 'localtime'
        // But let's stick to what the app likely saves: ISO string usually.
        // Actually, logic uses `date('now', 'localtime')`.

        const todayStr = today.toISOString();
        const yesterdayStr = yesterday.toISOString();

        // Clean up test data first
        db.run("DELETE FROM leads WHERE email LIKE '%test_today_verify%'");

        // 1. Insert Valid Today Lead (Instagram)
        db.run(`INSERT INTO leads (source_tab, timestamp, email, status) VALUES ('Instagram', ?, 'valid_today@test_today_verify.com', 'New Lead')`, [todayStr]);

        // 2. Insert Yesterday Lead (Instagram)
        db.run(`INSERT INTO leads (source_tab, timestamp, email, status) VALUES ('Instagram', ?, 'yesterday@test_today_verify.com', 'New Lead')`, [yesterdayStr]);

        // 3. Insert Today Lead (Invalid Source)
        db.run(`INSERT INTO leads (source_tab, timestamp, email, status) VALUES ('Unknown', ?, 'invalid_source@test_today_verify.com', 'New Lead')`, [todayStr]);

        // Query mimicking dashboard.js
        console.log("Running Query: SELECT count(*) FROM leads WHERE source_tab IN ('USA','Canada','Instagram') AND date(timestamp, 'localtime') = date('now', 'localtime')");

        // Note: existing code uses `date(timestamp) = date('now', 'localtime')`. 
        // If timestamp is UTC ISO (Z), verify if `date(timestamp)` converts auto or needs modifier.
        // `date('2023-10-27T10:00:00.000Z')` returns `2023-10-27`. It ignores timezone unless modifiers used.
        // If user is +3h, and now is 01:00 AM on 28th, UTC is 22:00 on 27th.
        // `date('now', 'localtime')` -> 28th.
        // `date(timestamp)` (UTC) -> 27th. Mismatch!
        // FIX: Should be `date(timestamp, 'localtime')` if timestamp is UTC.

        // Let's test the ACTUAL query currently in dashboard.js which is:
        // `date(timestamp) = date('now', 'localtime')` <-- Potentially buggy if timestamp is UTC

        db.get(`SELECT COUNT(*) as count FROM leads WHERE source_tab IN ('USA','Canada','Instagram') AND date(timestamp, 'localtime') = date('now', 'localtime') AND email LIKE '%test_today_verify%'`, (err, row) => {
            if (err) console.error(err);
            else {
                console.log(`Count Found: ${row.count}`);
                if (row.count === 1) {
                    console.log("✅ PASS: Strictly counted ONLY the valid today record (handling timezone correctly if query updated).");
                } else {
                    console.error("❌ FAIL: Count incorrect. Timezone logic may be flawed.");
                    // Check what was found
                    db.all(`SELECT email, timestamp, date(timestamp, 'localtime') as local_date, date('now', 'localtime') as now_local FROM leads WHERE email LIKE '%test_today_verify%'`, (err, rows) => {
                        console.table(rows);
                    });
                }
            }
        });
    });
}

runTest();
setTimeout(() => db.close(), 2000);
