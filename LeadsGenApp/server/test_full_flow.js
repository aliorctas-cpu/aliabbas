const axios = require('axios');

const BASE_URL = 'http://localhost:3000';
let token = '';

async function test() {
    console.log("🚀 Starting Full App Smoke Test...");

    try {
        // 1. Auth: Login
        console.log("\n[1] Testing Login...");
        const loginRes = await axios.post(`${BASE_URL}/auth/login`, {
            email: 'user@leadforge.com',
            password: 'UserPassword123!'
        });
        if (loginRes.data.token) {
            token = loginRes.data.token;
            console.log("✅ Login Successful. Token received.");
        } else {
            throw new Error("Login failed: No token");
        }

        // 2. Dashboard: Fetch All Leads (Sync Check)
        console.log("\n[2] Testing Dashboard Data Fetch...");
        const leadsRes = await axios.get(`${BASE_URL}/leads?limit=100`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const leads = leadsRes.data.data;
        console.log(`✅ Fetched ${leads.length} leads.`);

        if (leads.length === 0) throw new Error("No leads found! Sync might be broken.");

        // 3. Verify Data Integrity (Email & Category)
        console.log("\n[3] Verifying Data Fields...");
        const sample = leads.find(l => l.email && l.email.includes('@'));
        if (sample) {
            console.log(`✅ Data Verification Passed: Found lead with email (${sample.email})`);
        } else {
            console.warn("⚠️ Warning: No leads with valid email found in sample batch.");
        }

        // 4. Test Filtering (Simulating Dashboard 'USA' Chip)
        console.log("\n[4] Testing Country Filter (USA)...");
        const usaRes = await axios.get(`${BASE_URL}/leads?country=USA`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const usaLeads = usaRes.data.data;
        console.log(`✅ Filtered USA Leads: ${usaLeads.length}`);

        if (usaLeads.length > 0) {
            console.log(`🔎 Inspecting First USA Lead Email: "${usaLeads[0].email}"`);
            if (usaLeads[0].email && usaLeads[0].email.includes('@')) {
                console.log("✅ USA Lead has valid email.");
            } else {
                console.warn("⚠️ USA Lead missing email.");
            }
        }

        // 5. Test Single Lead Details (Simulating Card Click)
        if (leads[0]) {
            console.log(`\n[5] Fetching Details for Lead ID: ${leads[0].id}...`);
            const detailRes = await axios.get(`${BASE_URL}/leads/${leads[0].id}`, {
                headers: { Authorization: `Bearer ${token}` }
            });
            if (detailRes.data.id === leads[0].id) {
                console.log("✅ Lead Details Fetch Successful.");
            }
        }

        console.log("\n🎉 ALL SYSTEMS GO. App is healthy.");

    } catch (error) {
        console.error("\n❌ TEST FAILED:", error.message);
        if (error.response) {
            console.error("Response Data:", error.response.data);
        }
        process.exit(1);
    }
}

test();
