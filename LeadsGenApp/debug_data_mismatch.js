const { google } = require('googleapis');
const sqlite3 = require('sqlite3').verbose();
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'server', '.env') });

const KEY_PATH = path.join(__dirname, 'server', 'service_account.json');
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;
const dbPath = path.resolve(__dirname, 'server', 'leadsforge.db');

async function run() {
    console.log("=== DATA MISMATCH DIAGNOSTIC ===");

    // 1. Get Sheet Counts
    const auth = new google.auth.GoogleAuth({ keyFile: KEY_PATH, scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'] });
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });

    const tabs = [
        'Valid leads for USA',
        'Valid leads Canada',
        'Instagram leads'
    ];

    const sheetCounts = {};

    for (const tab of tabs) {
        try {
            const res = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: `${tab}!A:A` });
            const count = res.data.values ? res.data.values.length : 0;
            // Subtract 1 for header
            sheetCounts[tab] = Math.max(0, count - 1);
            console.log(`[SHEET] ${tab}: ${sheetCounts[tab]} rows (excl. header)`);
        } catch (e) {
            console.error(`[SHEET] Error ${tab}:`, e.message);
        }
    }

    // 2. Get DB Counts
    const db = new sqlite3.Database(dbPath);
    db.serialize(() => {
        db.all("SELECT source_tab, COUNT(*) as c FROM leads GROUP BY source_tab", (err, rows) => {
            if (err) console.error(err);
            else {
                console.log("\n[DATABASE] Counts:");
                console.table(rows);

                // Analysis
                console.log("\n--- ANALYSIS ---");
                const mapKey = { 'USA': 'Valid leads for USA', 'Canada': 'Valid leads Canada', 'Instagram': 'Instagram leads' };

                rows.forEach(r => {
                    const sheetName = mapKey[r.source_tab];
                    if (sheetName) {
                        const sheetC = sheetCounts[sheetName] || 0;
                        const dbC = r.c;
                        console.log(`${r.source_tab}: Sheet has ${sheetC}, DB has ${dbC}. Diff: ${sheetC - dbC}`);
                    }
                });
            }
            db.close();
        });
    });
}

run();
