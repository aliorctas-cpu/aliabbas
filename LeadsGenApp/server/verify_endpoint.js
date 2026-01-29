// Native fetch used

async function testEndpoint() {
    try {
        // 1. Login
        console.log("Logging in...");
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
        console.log("✅ Login successful. Token obtained.");

        // 2. Fetch USA Leads
        console.log("\nTesting /leads endpoint (USA)...");
        const usaRes = await fetch('http://localhost:3000/leads?tool_name=Location-Based%20Leads&country=USA', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const usaLeads = await usaRes.json();

        if (Array.isArray(usaLeads)) {
            console.log(`✅ USA Leads Count: ${usaLeads.length}`);
            if (usaLeads.length > 0) console.log(`Sample: ${JSON.stringify(usaLeads[0])}`);
        } else {
            console.error("❌ USA Response Error:", JSON.stringify(usaLeads, null, 2));
        }

        // 3. Fetch Instagram Leads
        console.log("\nTesting /leads endpoint (Instagram)...");
        const instaRes = await fetch('http://localhost:3000/leads?tool_name=Instagram%20Profile%20Scraper', {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const instaLeads = await instaRes.json();

        if (Array.isArray(instaLeads)) {
            console.log(`✅ Instagram Leads Count: ${instaLeads.length}`);
            if (instaLeads.length > 0) console.log(`Sample: ${JSON.stringify(instaLeads[0])}`);
        } else {
            console.error("❌ Instagram Response Error:", JSON.stringify(instaLeads, null, 2));
        }

    } catch (error) {
        console.error("❌ Test Failed:", error);
    }
}

testEndpoint();
