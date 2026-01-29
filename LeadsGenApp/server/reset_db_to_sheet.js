const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const { syncLeads } = require('./services/googleSheetsService');

const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

async function resetAndSync() {
    console.log("!!! INITIATING DATABASE RESET !!!");
    console.log("Reason: Mismatch between Sheet (User Reality) and DB (History Accumulation).");

    // 1. Truncate
    await new Promise((resolve, reject) => {
        db.run("DELETE FROM leads", (err) => {
            if (err) reject(err);
            else {
                console.log("✅ Database 'leads' table TRUNCATED.");
                resolve();
            }
        });
    });

    // 2. Sync
    console.log("Starting fresh sync from Google Sheets...");
    try {
        const stats = await syncLeads();
        console.log("✅ Sync Complete.");
        console.log(`Final Count in DB should be: ${stats.count}`);
    } catch (e) {
        console.error("Sync Failed:", e);
    } finally {
        // Verify final count
        db.get("SELECT COUNT(*) as count FROM leads", (err, row) => {
            console.log(`[VERIFICATION] Final DB Row Count: ${row ? row.count : 'Error'}`);
            db.close();
        });
    }
}

resetAndSync();
