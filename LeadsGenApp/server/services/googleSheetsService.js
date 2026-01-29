const { google } = require('googleapis');
const path = require('path');
console.log("Loading env from:", path.join(__dirname, '../.env'));
require('dotenv').config({ path: path.join(__dirname, '../.env') });

const SCOPES = ['https://www.googleapis.com/auth/spreadsheets.readonly'];
const KEY_PATH = path.join(__dirname, '../service_account.json');

// Configuration from .env
// Configuration from .env (and hardcoded fallback)
const SPREADSHEET_ID = process.env.SPREADSHEET_ID || '1ILFNfylmPEMJYGh8loniUQVTxaKPz0nxhhr7pHPzXfc';
console.log("SPREADSHEET_ID:", SPREADSHEET_ID);

const auth = new google.auth.GoogleAuth({
    keyFile: KEY_PATH,
    scopes: SCOPES,
});

const db = require('../db');

// Helper to map Sheet Row to DB Object
function mapRowToLead(row, headers, toolName, country, sourceTab) {
    const lead = {};
    headers.forEach((header, index) => {
        // Ensure header is a valid string before using it as a key
        if (typeof header === 'string' && header.trim() !== '') {
            lead[header] = row[index] || '';
        }
    });

    // Helper to find value from multiple potential keys
    const getVal = (keys) => {
        for (const k of keys) {
            let val = lead[k];
            if (val !== undefined && val !== '') {
                // Sanitize common scraper junk
                if (typeof val === 'string') {
                    const lower = val.toLowerCase().trim();
                    if (lower === 'not found' || lower === 'n/a' || lower === 'none' || lower === 'null' || lower === '-') {
                        continue; // Treat as empty
                    }
                }
                return val;
            }
        }
        return '';
    };

    // Mapping Logic
    return {
        unique_id: getVal(['unique_lead_id', 'id', 'uid']) || `gen-${Math.random().toString(36).substr(2, 9)}`,
        batch_id: getVal(['batch_id', 'batchid', 'batch', 'run_id']) || 'manual-sync',
        tool_name: toolName,
        country: country,
        source_tab: sourceTab, // Strict Source Tag
        timestamp: getVal(['date', 'timestamp', 'scraped_at', 'created_at']) || new Date().toISOString(),

        // Source of Truth: Google Sheets
        name: getVal(['name', 'business_name', 'company_name', 'company', 'title']),
        title: getVal(['title', 'position', 'role']) || '',
        category: getVal(['catagory', 'category', 'industry', 'business_category', 'niche']),
        industry: getVal(['industry', 'catagory', 'category']),
        state: getVal(['state', 'province', 'region']),
        city: getVal(['city', 'town', 'location']),
        street: getVal(['streat', 'street_address', 'street', 'address', 'full_address']),
        website: getVal(['website', 'url', 'site']),
        phone: getVal(['phone_number', 'phone', 'mobile', 'contact_number', 'contact']),
        email: getVal(['emails', 'recipient_email', 'email', 'email_address', 'contact_email', 'mail', 'valid_emails']),

        // Rich Data
        rating: getVal(['rating', 'stars', 'review_score', 'ratings']),
        reviews: getVal(['reviews', 'review_count', 'number_of_reviews']),
        business_analysis: getVal(['business_analysis', 'analysis', 'notes', 'summary', 'website_content']),
        social_links: getVal(['socials', 'social_links']) || JSON.stringify({
            facebook: getVal(['facebook', 'fb']),
            instagram: getVal(['instagram', 'ig', 'insta']),
            linkedin: getVal(['linkedin', 'li']),
            x: getVal(['x', 'twitter', 'tiktok']),
            tiktok: getVal(['tiktok'])
        }),

        // Email Construction
        email_body: getVal(['email_body', 'body', 'message', 'template']),
        email_subject: getVal(['subject_for_email', 'subject', 'email_subject', 'subject_line']),

        // Instagram Specific
        instagram_username: getVal(['username', 'handle', 'user_name', 'instagram_handle']),
        instagram_followers: getVal(['followers', 'follower_count', 'fans']),
        instagram_profile_url: getVal(['profile_link', 'instagram_profile', 'profile_url', 'url', 'profile', 'instagram_url', 'instagram']),
        instagram_description: getVal(['profile_description', 'description', 'bio', 'about'])
    };
}

// Function to fetch all tabs and sync to DB
async function syncLeads() {
    console.log("Starting Smart Sync...");
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });

    const tabsToSync = [
        { name: 'Valid leads for USA', tool: 'Location-Based Leads', country: 'USA', source_tab: 'USA' },
        { name: 'Valid leads Canada', tool: 'Location-Based Leads', country: 'Canada', source_tab: 'Canada' },
        { name: 'Instagram leads', tool: 'Instagram Profile Scraper', country: '', source_tab: 'Instagram' }
    ];

    let totalSynced = 0;
    let newLeads = 0;
    let updatedLeads = 0;

    for (const tab of tabsToSync) {
        try {
            console.log(`Syncing tab: ${tab.name}`);

            // 1. Fetch ALL existing leads for this source_tab
            const dbLeads = await new Promise((resolve, reject) => {
                db.all("SELECT * FROM leads WHERE source_tab = ?", [tab.source_tab], (err, rows) => {
                    if (err) reject(err);
                    else resolve(rows || []);
                });
            });

            // Map by a "Content Hash" for quick lookup, BUT keep array for duplicates
            // We want to match existing rows to sheet rows to preserve IDs if possible.
            // A simple greedy match: For a sheet row, find the FIRST DB lead that matches keys.
            // If found, use its ID and remove from pool.

            const validSheetLeadIds = [];

            const response = await sheets.spreadsheets.values.get({
                spreadsheetId: SPREADSHEET_ID,
                range: `${tab.name}!A:Z`,
            });

            const rows = response.data.values;
            if (!rows || rows.length === 0) {
                console.log(`[Warn] No data found in ${tab.name}`);
                // If existing leads exist but sheet is empty, they will be deleted later by orphan check
            } else {
                // Normalize headers
                const headers = rows[0].map(h => h.toLowerCase().trim().replace(/[\s\/]+/g, '_').replace(/[^\w_]/g, ''));
                const dataRows = rows.slice(1);

                for (const row of dataRows) {
                    const sheetLead = mapRowToLead(row, headers, tab.tool, tab.country, tab.source_tab);

                    // Identify Lead - Relaxed Content Check
                    if (!sheetLead.email && !sheetLead.phone && !sheetLead.name && !sheetLead.instagram_username && !sheetLead.instagram_profile_url) {
                        continue;
                    }

                    // FIND MATCH in existing dbLeads (Greedy Matching)
                    const matchIndex = dbLeads.findIndex(l => {
                        return (sheetLead.email && sheetLead.email === l.email) ||
                            (sheetLead.phone && sheetLead.phone === l.phone) ||
                            (sheetLead.instagram_username && sheetLead.instagram_username === l.instagram_username) ||
                            (sheetLead.instagram_profile_url && sheetLead.instagram_profile_url === l.instagram_profile_url) ||
                            (sheetLead.name && sheetLead.name === l.name);
                    });

                    if (matchIndex !== -1) {
                        // UPDATE EXISTING
                        const existingLead = dbLeads[matchIndex];
                        // Removed from pool so next duplicate can't claim it
                        dbLeads.splice(matchIndex, 1);
                        validSheetLeadIds.push(existingLead.id);

                        await new Promise((resolve, reject) => {
                            db.run(`UPDATE leads SET 
                                tool_name = ?, country = ?, source_tab = ?,
                                name = ?, title = ?, category = ?, industry = ?, 
                                state = ?, city = ?, street = ?, website = ?, 
                                phone = ?, email = ?,
                                rating = ?, reviews = ?, business_analysis = ?, social_links = ?,
                                email_body = ?, email_subject = ?,
                                instagram_username = ?, instagram_followers = ?, instagram_profile_url = ?, instagram_description = ?
                                WHERE id = ?`,
                                [
                                    sheetLead.tool_name, sheetLead.country, sheetLead.source_tab,
                                    sheetLead.name, sheetLead.title, sheetLead.category, sheetLead.industry,
                                    sheetLead.state, sheetLead.city, sheetLead.street, sheetLead.website,
                                    sheetLead.phone, sheetLead.email,
                                    sheetLead.rating, sheetLead.reviews, sheetLead.business_analysis, sheetLead.social_links,
                                    sheetLead.email_body, sheetLead.email_subject,
                                    sheetLead.instagram_username, sheetLead.instagram_followers, sheetLead.instagram_profile_url, sheetLead.instagram_description,
                                    existingLead.id
                                ], function (err) {
                                    if (err) reject(err);
                                    else resolve();
                                }
                            );
                        });
                        updatedLeads++;
                    } else {
                        // INSERT NEW
                        await new Promise((resolve, reject) => {
                            db.run(`INSERT INTO leads (
                                unique_id, batch_id, tool_name, country, source_tab, timestamp,
                                name, title, category, industry, state, city, street,
                                website, phone, email, rating, reviews,
                                email_body, email_subject, business_analysis, social_links, 
                                instagram_username, instagram_followers, instagram_profile_url, instagram_description,
                                status
                            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'New Lead')`,
                                [
                                    sheetLead.unique_id, sheetLead.batch_id, sheetLead.tool_name, sheetLead.country, sheetLead.source_tab, sheetLead.timestamp,
                                    sheetLead.name, sheetLead.title, sheetLead.category, sheetLead.industry, sheetLead.state, sheetLead.city, sheetLead.street,
                                    sheetLead.website, sheetLead.phone, sheetLead.email, sheetLead.rating, sheetLead.reviews,
                                    sheetLead.email_body, sheetLead.email_subject, sheetLead.business_analysis, sheetLead.social_links,
                                    sheetLead.instagram_username, sheetLead.instagram_followers, sheetLead.instagram_profile_url, sheetLead.instagram_description
                                ], function (err) {
                                    if (err) reject(err);
                                    else {
                                        validSheetLeadIds.push(this.lastID);
                                        resolve();
                                    }
                                }
                            );
                        });
                        newLeads++;
                    }
                    totalSynced++;
                }
            }

            // CLEANUP: Delete leads in DB that are NO LONGER in the Sheet
            // We can delete specifically records that were NOT in validSheetLeadIds for this source_tab.
            // IMPORTANT: If duplicate calculation was correct, validSheetLeadIds contains one ID per sheet row.
            // Any DB row NOT in this list is an "orphan" (e.g. user deleted row from sheet).
            // This also handles the case where DB had 2 duplicates but Sheet now has 1. One DB row was matched, other remains -> deleted.

            if (validSheetLeadIds.length > 0) {
                await new Promise((resolve, reject) => {
                    const placeholders = validSheetLeadIds.map(() => '?').join(',');
                    const sql = `DELETE FROM leads WHERE source_tab = ? AND id NOT IN (${placeholders})`;
                    const params = [tab.source_tab, ...validSheetLeadIds];

                    db.run(sql, params, function (err) {
                        if (err) {
                            console.error(`[DEBUG] Error deleting orphaned leads for ${tab.source_tab}:`, err);
                            reject(err);
                        } else {
                            if (this.changes > 0) console.log(`[SYNC] Deleted ${this.changes} orphaned leads from ${tab.source_tab}`);
                            resolve();
                        }
                    });
                });
            } else {
                // If NO valid IDs found (empty sheet or all skipped), wipe the tab
                await new Promise((resolve, reject) => {
                    db.run(`DELETE FROM leads WHERE source_tab = ?`, [tab.source_tab], function (err) {
                        if (err) reject(err);
                        else {
                            if (this.changes > 0) console.log(`[SYNC] Wiped all leads for ${tab.source_tab}`);
                            resolve();
                        }
                    });
                });
            }

        } catch (e) {
            console.error(`Error syncing tab ${tab.name}:`, e);
        }
    }
    console.log(`Sync Complete. Total processed: ${totalSynced}. New: ${newLeads}, Updated: ${updatedLeads}`);
    return { count: totalSynced, new: newLeads, updated: updatedLeads };
}

// Keep getLeads for direct access if needed, or alias to DB fetch?
// Requirements say "Fetch leads from Google Sheets", but also "User interactive filters" implies DB speed.
// We will use syncLeads to populate DB, and getLeads will read DB.

async function getLeadsFromDB(toolName, country) {
    return new Promise((resolve, reject) => {
        let query = "SELECT * FROM leads WHERE 1=1";
        const params = [];

        if (toolName) {
            query += " AND tool_name = ?";
            params.push(toolName);
        }
        if (country) {
            query += " AND country = ?";
            params.push(country);
        }

        query += " ORDER BY timestamp DESC"; // Default sort

        db.all(query, params, (err, rows) => {
            if (err) reject(err);
            else resolve(rows);
        });
    });
}


async function getInstagramLeadsDirectly() {
    console.log("Fetching Instagram Leads directly from Sheets...");
    const client = await auth.getClient();
    const sheets = google.sheets({ version: 'v4', auth: client });

    const tabName = 'Instagram leads';

    try {
        const response = await sheets.spreadsheets.values.get({
            spreadsheetId: SPREADSHEET_ID,
            range: `${tabName}!A:Z`,
        });

        const rows = response.data.values;
        if (!rows || rows.length === 0) {
            console.log(`[Warn] No data found in ${tabName}`);
            return [];
        }

        // Normalize headers
        const headers = rows[0].map(h => h.toLowerCase().trim().replace(/[\s\/]+/g, '_').replace(/[^\w_]/g, ''));
        const dataRows = rows.slice(1);

        const leads = dataRows.map(row => mapRowToLead(row, headers, 'Instagram Profile Scraper', ''));
        return leads;
    } catch (error) {
        console.error("Error fetching Instagram leads directly:", error);
        throw new Error("Unable to fetch Instagram leads. Please try again later.");
    }
}

module.exports = { getLeads: getLeadsFromDB, syncLeads, getInstagramLeadsDirectly };

