const jwt = require('jsonwebtoken');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, 'server/.env') });
// Native fetch is available in Node 20
// const fetch = require('node-fetch');

const secret = process.env.JWT_SECRET || 'dev_secret_key_change_in_production'; // Match server middleware
const token = jwt.sign({ id: 1, email: 'admin@leadforge.com' }, secret, { expiresIn: '1h' });

console.log("Generated Token:", token);

async function testApi() {
    const batchId = '993e216b-f453-4cbb-b325-3390f5dc5978'; // Use a known existing batch from previous log
    const url = `http://localhost:3000/leads?tool_name=Instagram%20Profile%20Scraper&batch_id=${batchId}`;

    console.log(`Fetching: ${url}`);

    try {
        const res = await fetch(url, {
            headers: {
                'Authorization': `Bearer ${token}`
            }
        });

        if (!res.ok) {
            console.error("Status:", res.status);
            console.error("Text:", await res.text());
            return;
        }

        const json = await res.json();
        console.log("Response Data Length:", json.data ? json.data.length : 'N/A');
        if (json.data && json.data.length > 0) {
            console.log("First Item Batch ID:", json.data[0].batch_id);
        }
        console.log("Pagination:", json.pagination);

    } catch (e) {
        console.error("Error:", e);
    }
}

testApi();
