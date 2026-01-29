const db = require('./server/db');

db.all(`SELECT source_tab, count(*) as count FROM leads GROUP BY source_tab`, [], (err, rows) => {
    if (err) {
        console.error(err);
    } else {
        console.log("Leads per Source Tab:");
        console.table(rows);
    }
    // Also check for Instagram leads specifically to see their fields
    db.all(`SELECT id, name, instagram_username, instagram_profile_url FROM leads WHERE source_tab = 'Instagram' LIMIT 5`, [], (err, rows) => {
        if (err) console.error(err);
        else {
            console.log("\nSample Instagram Leads:");
            console.table(rows);
        }
    });
});
