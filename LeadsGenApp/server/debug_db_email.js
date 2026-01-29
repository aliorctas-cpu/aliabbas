const db = require('./db');
db.get("SELECT * FROM leads WHERE email != '' AND email IS NOT NULL LIMIT 1", [], (err, row) => {
    if (err) console.error(err);
    else console.log("Lead with Email:", row);
});
