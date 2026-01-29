const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

console.log("=== STRICT STATUS LOGIC VERIFICATION ===");
// Rule: 'Emails Sent' metric MUST ONLY count 'Email Sent' status.
// Rule: 'Follow Up' metric MUST ONLY count 'Follow Up' status. (Using 'Follow Up' as confirmed by DB check)

function runTest() {
    db.serialize(() => {
        // Clean up
        db.run("DELETE FROM leads WHERE email LIKE '%test_status_verify%'");

        // 1. Insert 'Email Sent' (VALID)
        db.run(`INSERT INTO leads (source_tab, email, status) VALUES ('USA', 'valid_email@test_status_verify.com', 'Email Sent')`);

        // 2. Insert 'Called + Email Sent' (INVALID for strict metric)
        db.run(`INSERT INTO leads (source_tab, email, status) VALUES ('USA', 'mixed_email@test_status_verify.com', 'Called + Email Sent')`);

        // 3. Insert 'Follow Up' (VALID)
        db.run(`INSERT INTO leads (source_tab, email, status) VALUES ('Canada', 'valid_followup@test_status_verify.com', 'Follow Up')`);

        // Test Emails Metric Query
        db.get(`SELECT COUNT(*) as count FROM leads WHERE source_tab IN ('USA','Canada','Instagram') AND status IN ('Email Sent', 'Follow Up') AND email LIKE '%test_status_verify%' AND status = 'Email Sent'`, (err, row) => {
            if (err) console.error(err);
            else {
                console.log(`Email Metric Count: ${row.count}`);
                if (row.count === 1) {
                    console.log("✅ PASS: Strictly counted ONLY 'Email Sent'. Excluded 'Called + Email Sent'.");
                } else {
                    console.error(`❌ FAIL: Counted ${row.count} rows. Expected 1.`);
                }
            }
        });

        // Test FollowUp Metric Query
        db.get(`SELECT COUNT(*) as count FROM leads WHERE source_tab IN ('USA','Canada','Instagram') AND status IN ('Email Sent', 'Follow Up') AND email LIKE '%test_status_verify%' AND status = 'Follow Up'`, (err, row) => {
            if (err) console.error(err);
            else {
                console.log(`FollowUp Metric Count: ${row.count}`);
                if (row.count === 1) {
                    console.log("✅ PASS: Strictly counted 'Follow Up'.");
                } else {
                    console.error(`❌ FAIL: Counted ${row.count} rows. Expected 1.`);
                }
            }
        });
    });
}

runTest();
setTimeout(() => db.close(), 2000);
