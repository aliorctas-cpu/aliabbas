const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');
// const fetch = require('node-fetch'); // Native fetch is available in Node 18+
const { randomUUID } = require('crypto');

// Trigger Endpoint: Proxies to n8n
router.post('/trigger', authenticateToken, async (req, res) => {
    const { tool_name, ...otherData } = req.body;
    const userId = req.user.id;
    const batchId = randomUUID();
    const triggerDate = new Date().toISOString();

    // Construct the structured payload as requested
    const structuredPayload = {
        headers: {
            "x-forwarded-for": req.ip || "127.0.0.1",
            "x-forwarded-host": "n8n.srv1067515.hstgr.cloud",
            "x-forwarded-proto": "https",
            "x-real-ip": req.ip || "127.0.0.1"
            // Note: We cannot easily spoof real headers in a fetch call to appear as such on the receiving end unless we send them as keys in a JSON body, which seems to be the request.
        },
        params: {},
        query: {
            batch_id: batchId
        },
        body: {
            tool_name: tool_name,
            timestamp: triggerDate,
            industry: otherData.industry || otherData.username || '',
            city: otherData.city || '',
            state: otherData.state || '',
            country: otherData.country || '',
            // Sending input criteria as "leads" context is wrong, but we can send an empty leads array or just the inputs.
            // The prompt says "Prepare JSON Payload... leads: [...]".
            // Since we are triggering, we don't have leads yet. We send the *search criteria*.
            // We'll leave 'leads' empty or omit it for the trigger. The user might have meant the *callback* payload.
            // But to be safe and match the structure:
            leads: []
        },
        webhookUrl: "https://n8n.srv1067515.hstgr.cloud/webhook/8268991e-d9a4-4cf6-92cf-7fa90058b6e4",
        executionMode: "production"
    };

    // Log the start
    db.run(`INSERT INTO logs (tool_name, message, user_id) VALUES (?, ?, ?)`,
        [tool_name, `Started batch ${batchId} for ${tool_name}`, userId]);

    try {
        const n8nUrl = 'https://n8n.srv1067515.hstgr.cloud/webhook/8268991e-d9a4-4cf6-92cf-7fa90058b6e4';

        fetch(n8nUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(structuredPayload)
        }).then(async (n8nRes) => {
            if (!n8nRes.ok) {
                const text = await n8nRes.text();
                throw new Error(`n8n responded with ${n8nRes.status}: ${text}`);
            }
            db.run(`INSERT INTO logs (tool_name, message, user_id) VALUES (?, ?, ?)`,
                [tool_name, `Successfully triggered n8n for batch ${batchId}`, userId]);
        }).catch(err => {
            console.error("Error calling n8n:", err);
            db.run(`INSERT INTO logs (tool_name, message, user_id) VALUES (?, ?, ?)`,
                [tool_name, `Error triggering n8n: ${err.message}`, userId]);
        });

        res.json({ message: 'Workflow started', batch_id: batchId, status: 'processing' });

    } catch (err) {
        console.error("Trigger error:", err);
        res.status(500).json({ error: 'Failed to trigger workflow' });
    }
});

// Process Batch Endpoint: Receives data from n8n
// Payload expected: { batch_id, leads: [ { ...leadData } ] }
// Note: n8n should pass back the original batch_id
router.post('/process-batch', async (req, res) => {
    const { batch_id, leads, tool_name, user_id } = req.body; // Added user_id to destructuring

    if (!batch_id || !leads || !Array.isArray(leads) || !tool_name || !user_id) { // Added user_id to validation
        console.error(`[Process Batch Error] Invalid payload. Batch: ${batch_id}, Leads: ${leads?.length}, User: ${user_id}`);
        return res.status(400).json({ error: 'Invalid payload: missing batch_id, leads, tool_name, or user_id' });
    }

    console.log(`[Process Batch Start] Processing batch ${batch_id} for user ${user_id} with ${leads.length} leads`);

    let addedCount = 0;
    let skippedCount = 0;

    // Prepare statements outside the loop for efficiency
    const stmtCheck = db.prepare("SELECT id FROM leads WHERE unique_id = ? AND user_id = ?");
    const stmtInsert = db.prepare(`INSERT INTO leads (
        tool_name, industry, city, state, country, 
        user_id, batch_id, unique_id, 
        name, title, street, website, phone, email, 
        social_links, followers, profile_description, 
        rating, reviews, business_analysis, email_subject, email_body,
        timestamp
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`);

    const util = require('util');
    const dbRun = util.promisify(db.run.bind(db));
    const dbGet = util.promisify(db.get.bind(db));  // db.get returns (err, row), promisify handles this.
    // Note: stmt.get and stmt.run are methods on statement, not db. Binding might be tricky.
    // Simpler: use db.get/db.run directly? No, statements are prepared.
    // Let's promisify the statement methods manually or just wrap them.

    const runStmt = (stmt, ...params) => new Promise((resolve, reject) => {
        stmt.run(...params, function (err) {
            if (err) reject(err);
            else resolve(this);
        });
    });

    const getStmt = (stmt, ...params) => new Promise((resolve, reject) => {
        stmt.get(...params, (err, row) => {
            if (err) reject(err);
            else resolve(row);
        });
    });

    const processLeads = async () => {
        try {
            await dbRun("BEGIN TRANSACTION");

            for (const lead of leads) {
                let uniqueKey = lead.unique_id;
                if (!uniqueKey) {
                    if (tool_name === 'Instagram Profile Scraper') {
                        uniqueKey = lead.username;
                    } else {
                        uniqueKey = `${lead.industry || ''}-${lead.city || ''}-${lead.state || ''}-${lead.country || ''}-${lead.website || lead.email || 'no-contact'}`;
                    }
                }

                // Check existence (Robust Deduplication)
                // We check unique_id OR email OR phone OR instagram_username
                const row = await new Promise((resolve, reject) => {
                    const params = [uniqueKey, user_id];
                    let query = "SELECT id FROM leads WHERE (unique_id = ? AND user_id = ?)";

                    if (lead.email) {
                        query += " OR (email = ?)";
                        params.push(lead.email);
                    }
                    if (lead.phone) {
                        query += " OR (phone = ?)";
                        params.push(lead.phone);
                    }
                    if (lead.username) {
                        query += " OR (instagram_username = ?)";
                        params.push(lead.username);
                    }

                    query += " LIMIT 1";

                    db.get(query, params, (err, row) => {
                        if (err) reject(err);
                        else resolve(row);
                    });
                });

                if (row) {
                    skippedCount++;
                } else {
                    await runStmt(stmtInsert,
                        tool_name,
                        lead.industry || lead.username || 'N/A',
                        lead.city || 'N/A',
                        lead.state || 'N/A',
                        lead.country || 'N/A',
                        user_id,
                        batch_id,
                        uniqueKey,
                        lead.name || '',
                        lead.title || '',
                        lead.street || '',
                        lead.website || lead.instagram_profile || '', // map instagram profile to website col if needed, or dedicated
                        lead.phone || '',
                        lead.email || '',
                        typeof lead.social_links === 'object' ? JSON.stringify(lead.social_links) : (lead.social_links || '{}'),
                        lead.followers || '',
                        lead.profile_description || '',
                        lead.rating || '',
                        lead.reviews || '',
                        lead.business_analysis || '',
                        lead.email_subject || '',
                        lead.email_body || ''
                    );
                    addedCount++;
                }
            }

            await dbRun("COMMIT");

        } catch (error) {
            await dbRun("ROLLBACK");
            throw error;
        }
    };

    try {
        await processLeads();

        db.run(`INSERT INTO logs (tool_name, message, user_id) VALUES (?, ?, ?)`,
            [tool_name, `Batch ${batch_id} complete. Added: ${addedCount}, Skipped: ${skippedCount}`, user_id]);

        stmtCheck.finalize();
        stmtInsert.finalize();

        res.json({ status: 'completed', added: addedCount, skipped: skippedCount });

    } catch (err) {
        console.error("Batch processing error:", err);
        stmtCheck.finalize();
        stmtInsert.finalize();
        res.status(500).json({ error: err.message });
    }
});

module.exports = router;
