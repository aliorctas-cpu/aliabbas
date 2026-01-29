const db = require('./server/db');

console.log("--- Recent Logs ---");
db.all("SELECT * FROM logs ORDER BY timestamp DESC LIMIT 10", [], (err, rows) => {
    if (err) console.error(err);
    else console.table(rows);

    console.log("\n--- Recent Leads (Last 10) ---");
    db.all("SELECT id, name, batch_id, timestamp, tool_name FROM leads ORDER BY timestamp DESC LIMIT 10", [], (err, leads) => {
        if (err) console.error(err);
        else console.table(leads);
    });
});
