const axios = require('axios');

async function checkHealth() {
    try {
        console.log("Checking Backend Health...");
        const res = await axios.get('http://localhost:3000');
        console.log("Response:", res.status, res.statusText);
        console.log("Backend is UP.");
    } catch (e) {
        console.error("Backend unreachable:", e.message);
    }
}
checkHealth();
