const { google } = require('googleapis');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'server', '.env') });

const KEY_PATH = path.join(__dirname, 'server', 'service_account.json');
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;

async function run() {
    const auth = new google.auth.GoogleAuth({ keyFile: KEY_PATH, scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'] });
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });

    console.log(`--- SYSTEM REPORT ---`);
    console.log(`Time: ${new Date().toISOString()}`);
    console.log(`Target Spreadsheet ID: ${SPREADSHEET_ID}`);

    // Get Spreadsheet Title
    const meta = await sheets.spreadsheets.get({ spreadsheetId: SPREADSHEET_ID });
    console.log(`Spreadsheet Name: ${meta.data.properties.title}`);

    const tabs = ['Valid leads for USA', 'Valid leads Canada', 'Instagram leads'];

    for (const tab of tabs) {
        try {
            const res = await sheets.spreadsheets.values.get({ spreadsheetId: SPREADSHEET_ID, range: `${tab}!A:A` });
            const count = res.data.values ? res.data.values.length : 0;
            console.log(`Tab '${tab}': ${count} rows found by API.`);
        } catch (e) {
            console.log(`Tab '${tab}': ERROR - ${e.message}`);
        }
    }
}
run();
