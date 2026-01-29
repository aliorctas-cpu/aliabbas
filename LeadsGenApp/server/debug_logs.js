const db = require('./db');

const query = `
    SELECT * FROM logs 
    ORDER BY timestamp DESC 
    LIMIT 20
`;

db.all(query, [], (err, rows) => {
    if (err) {
        console.error("Error:", err);
        return;
    }
    console.log("Recent Logs:");
    console.table(rows);
});
