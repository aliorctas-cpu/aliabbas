const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

async function testInstagram() {
    console.log("Testing Instagram Direct Endpoint...");
    try {
        // Login
        const login = await axios.post(`${BASE_URL}/auth/login`, {
            email: 'user@leadforge.com',
            password: 'UserPassword123!'
        });
        const token = login.data.token;

        // Fetch Instagram Leads
        console.log("Fetching...");
        const res = await axios.get(`${BASE_URL}/leads/instagram-direct`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        const data = res.data.data;
        console.log(`✅ Success! Received ${data.length} Instagram leads.`);
        if (data.length > 0) {
            console.log("Sample Lead:", data[0].name, "|", data[0].instagram_username);
        }

    } catch (e) {
        console.error("❌ Failed:", e.message);
        if (e.response) console.error(e.response.data);
    }
}

testInstagram();
