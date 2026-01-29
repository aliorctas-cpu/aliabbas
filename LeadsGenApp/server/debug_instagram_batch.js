const db = require('./db');

const query = `
    SELECT id, name, instagram_username, batch_id, timestamp 
    FROM leads 
    ORDER BY timestamp DESC 
    LIMIT 10
`;

db.all(query, [], (err, rows) => {
    if (err) {
        console.error("Error:", err);
        return;
    }
    console.log("Recent Leads in DB:");
    console.table(rows);
});
