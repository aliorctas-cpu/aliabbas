// Native fetch used

async function testEndpoint() {
    try {
        console.log("🔹 1. AUTHENTICATION");
        console.log("Logging in as admin...");
        const loginRes = await fetch('http://localhost:3000/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                email: 'admin@leadforge.com',
                password: 'AdminPassword123!'
            })
        });

        const loginData = await loginRes.json();
        if (!loginRes.ok) throw new Error(`Login failed: ${loginData.message}`);

        const token = loginData.token;
        console.log("✅ Login successful.\n");

        console.log("🔹 2. LEAD SYNCHRONIZATION (Sheets -> DB)");
        console.log("Triggering Sync...");
        const syncRes = await fetch('http://localhost:3000/leads/sync', {
            method: 'POST',
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const syncData = await syncRes.json();
        if (!syncRes.ok) console.error("❌ Sync Failed:", syncData);
        else console.log(`✅ Sync Complete. Total synced: ${syncData.count}\n`);

        console.log("🔹 3. DATA VERIFICATION (USA Leads)");
        const usaRes = await fetch('http://localhost:3000/leads?tool_name=Location-Based%20Leads&country=USA', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const usaLeads = await usaRes.json();

        if (Array.isArray(usaLeads) && usaLeads.length > 0) {
            console.log(`✅ Retrieved ${usaLeads.length} USA leads.`);
            const lead = usaLeads[0];
            console.log("   Checking data integrity for first lead:");
            console.log(`   - Name: ${lead.name}`);
            console.log(`   - City: ${lead.city}`);
            console.log(`   - Status: ${lead.status} (Expected: Active or similar)`);
            console.log(`   - Business Analysis: ${lead.business_analysis ? 'Present' : 'Missing'}`);
            console.log(`   - Email Body: ${lead.email_body ? 'Present' : 'Missing'}`);

            if (!lead.business_analysis) console.warn("   ⚠️ Warning: Business Analysis column might be empty in Sheet or mapping failed.");
        } else {
            console.error("❌ No USA leads found after sync.");
        }

        console.log("\n🔹 4. DATA VERIFICATION (Instagram Leads)");
        const instaRes = await fetch('http://localhost:3000/leads?tool_name=Instagram%20Profile%20Scraper', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const instaLeads = await instaRes.json();
        if (Array.isArray(instaLeads) && instaLeads.length > 0) {
            console.log(`✅ Retrieved ${instaLeads.length} Instagram leads.`);
            console.log(`   - Sample Handle: ${instaLeads[0].category || instaLeads[0].industry}`);
        } else {
            console.error("❌ No Instagram leads found.");
        }

    } catch (error) {
        console.error("❌ Test Failed:", error);
    }
}

testEndpoint();
