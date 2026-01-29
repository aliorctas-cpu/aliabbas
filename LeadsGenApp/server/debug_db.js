const db = require('./db');

db.all("SELECT tool_name, country, count(*) as count FROM leads GROUP BY tool_name, country", [], (err, rows) => {
    if (err) {
        console.error("Error:", err);
    } else {
        console.log("Leads Summary by Tool/Country:");
        console.table(rows);
    }
});

db.all("SELECT * FROM leads LIMIT 1", [], (err, rows) => {
    console.log("Sample Row:", rows[0]);
});
