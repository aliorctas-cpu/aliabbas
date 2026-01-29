const db = require('./db');

// Simulate the frontend sending a start time (UTC ISO)
const mockStartTime = new Date(Date.now() - 1000 * 60 * 10).toISOString(); // 10 mins ago

const query = `
    SELECT count(*) as count 
    FROM leads 
    WHERE tool_name = 'Instagram Profile Scraper'
    AND timestamp >= datetime(?)
`;

console.log("Mock Start Time (Client):", mockStartTime);
console.log("Running Query:", query);

db.all(query, [mockStartTime], (err, rows) => {
    if (err) {
        console.error("Query Error:", err);
    } else {
        console.log("Query Result (Count):", rows);
    }

    // Also just dump the raw timestamps to see format
    db.all("SELECT id, timestamp FROM leads WHERE tool_name = 'Instagram Profile Scraper' ORDER BY timestamp DESC LIMIT 5", [], (err, leads) => {
        console.log("\nRaw Lead Timestamps in DB:");
        console.table(leads);
    });
});
