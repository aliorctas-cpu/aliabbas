const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const { google } = require('googleapis');
const KEY_PATH = path.join(__dirname, 'service_account.json');
const SPREADSHEET_ID = process.env.SPREADSHEET_ID;

const auth = new google.auth.GoogleAuth({
    keyFile: KEY_PATH,
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
});

// Helper to map Sheet Row to DB Object
function mapRowToLead(row, headers, toolName, country) {
    const lead = {};
    headers.forEach((header, index) => {
        if (typeof header === 'string' && header.trim() !== '') {
            lead[header] = row[index] || '';
        }
    });

    const getVal = (keys) => {
        for (const k of keys) {
            if (lead[k] !== undefined && lead[k] !== '') return lead[k];
        }
        return '';
    };

    return {
        category: getVal(['catagory', 'category', 'industry', 'business_category', 'niche']),
        email: getVal(['emails', 'recipient_email', 'email', 'email_address', 'contact_email', 'mail']),
        street: getVal(['street_address', 'street', 'address', 'full_address']),
        email_body: getVal(['email_body', 'body', 'message', 'template']),
        email_subject: getVal(['subject_for_email', 'subject', 'email_subject', 'subject_line'])
    };
}

async function run() {
    console.log("Debugging Mapping on Real Data...");
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });

    const tabs = ['Valid leads for USA', 'Valid leads Canada'];

    for (const tab of tabs) {
        try {
            console.log(`\n--- Checking ${tab} ---`);
            const response = await sheets.spreadsheets.values.get({
                spreadsheetId: SPREADSHEET_ID,
                range: `${tab}!A1:Z5`, // Get a few rows
            });

            const rows = response.data.values;
            if (!rows || rows.length === 0) continue;

            // Normalize Headers exactly like service
            const headers = rows[0].map(h => h.toLowerCase().trim().replace(/[\s\/]+/g, '_').replace(/[^\w_]/g, ''));
            console.log("Normalized Headers:", JSON.stringify(headers));

            // Map First Data Row
            if (rows.length > 1) {
                const lead = mapRowToLead(rows[1], headers, 'TestTool', 'TestCountry');
                console.log("Mapped Lead:", JSON.stringify(lead, null, 2));
            }

        } catch (e) {
            console.error(`Error fetching ${tab}:`, e.message);
        }
    }
}

run();
