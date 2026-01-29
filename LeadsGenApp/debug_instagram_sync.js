const { google } = require('googleapis');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'server/.env') });

const KEY_PATH = path.join(__dirname, 'server/service_account.json');
const SPREADSHEET_ID = process.env.SPREADSHEET_ID || '1ILFNfylmPEMJYGh8loniUQVTxaKPz0nxhhr7pHPzXfc';

const auth = new google.auth.GoogleAuth({
    keyFile: KEY_PATH,
    scopes: ['https://www.googleapis.com/auth/spreadsheets.readonly'],
});

function mapRowToLead(row, headers) {
    const lead = {};
    headers.forEach((header, index) => {
        if (typeof header === 'string' && header.trim() !== '') {
            lead[header] = row[index] || '';
        }
    });

    const getVal = (keys) => {
        for (const k of keys) {
            let val = lead[k];
            if (val !== undefined && val !== '') {
                if (typeof val === 'string') {
                    const lower = val.toLowerCase().trim();
                    if (lower === 'not found' || lower === 'n/a' || lower === 'none' || lower === 'null' || lower === '-') return '';
                }
                return val;
            }
        }
        return '';
    };

    return {
        name: getVal(['name', 'business_name', 'company_name', 'company', 'title']),
        email: getVal(['emails', 'recipient_email', 'email', 'email_address']),
        phone: getVal(['phone_number', 'phone', 'mobile']),
        instagram_username: getVal(['username', 'handle', 'user_name', 'instagram_handle']),
        instagram_profile_url: getVal(['profile_link', 'instagram_profile', 'profile_url']),
        _raw: JSON.stringify(row) // Keep raw for debugging
    };
}

async function debugSync() {
    console.log("Fetching Instagram leads...");
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });

    const response = await sheets.spreadsheets.values.get({
        spreadsheetId: SPREADSHEET_ID,
        range: `Instagram leads!A:Z`,
    });

    const rows = response.data.values;
    console.log(`Total Rows Fetched: ${rows ? rows.length : 0}`);

    if (!rows || rows.length === 0) return;

    const headers = rows[0].map(h => h.toLowerCase().trim().replace(/[\s\/]+/g, '_').replace(/[^\w_]/g, ''));
    console.log("Headers:", headers);

    const dataRows = rows.slice(1);

    let validCount = 0;
    let skippedCount = 0;
    const leads = [];

    dataRows.forEach((row, i) => {
        const lead = mapRowToLead(row, headers);

        // REPLICATE THE STRICT SKIP LOGIC
        // "Must have at least ONE significant field"
        const isValid = lead.email || lead.phone || lead.name || lead.instagram_username || lead.instagram_profile_url;

        if (isValid) {
            validCount++;
            leads.push(lead);
            console.log(`[ROW ${i + 2}] VALID: Name="${lead.name}" User="${lead.instagram_username}" URL="${lead.instagram_profile_url}"`);
        } else {
            skippedCount++;
            console.log(`[ROW ${i + 2}] SKIPPED: Raw=${lead._raw}`);
        }
    });

    console.log(`\nAnalysis:`);
    console.log(`Total Data Rows: ${dataRows.length}`);
    console.log(`Valid Leads Identified: ${validCount}`);
    console.log(`Skipped Rows: ${skippedCount}`);

    // DEDUPLICATION SIMULATION
    console.log(`\nChecking for internal duplicates (Merging)...`);
    const uniqueLeads = [];
    const seen = new Set();

    leads.forEach(lead => {
        // Create a signature based on the Dedupe Keys
        // Note: The real DB logic is complex (OR conditions).
        // Let's simply check if ANY key matches a previously seen lead.

        let match = null;
        for (const existing of uniqueLeads) {
        }
        // Correct simulation:
        // We need to see if this lead WOULD match any existing lead in the "DB" (simulated by uniqueLeads)

        const existingIndex = uniqueLeads.findIndex(l => {
            return (lead.email && lead.email === l.email) ||
                (lead.phone && lead.phone === l.phone) ||
                (lead.instagram_username && lead.instagram_username === l.instagram_username) ||
                (lead.instagram_profile_url && lead.instagram_profile_url === l.instagram_profile_url) ||
                (lead.name && lead.name === l.name);
        });

        if (existingIndex !== -1) {
            console.log(`[MERGE] Lead "${lead.name || lead.instagram_username}" merges with existing "${uniqueLeads[existingIndex].name || uniqueLeads[existingIndex].instagram_username}"`);
        } else {
            uniqueLeads.push(lead);
        }
    });

    console.log(`Unique Leads after Merge: ${uniqueLeads.length}`);
}

debugSync().catch(console.error);
