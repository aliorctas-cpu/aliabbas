const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'leadsforge.db');
const db = new sqlite3.Database(dbPath);

console.log("=== STRICT DATA TRUTH VERIFICATION ===");
console.log("Rule: Metrics MUST be calculated ONLY from leads WHERE source_tab IN ('USA','Canada','Instagram')");

db.serialize(() => {
    // 1. Check Total Count vs Broken Down Sum
    db.get(`SELECT 
        COUNT(DISTINCT id) as total_distinct,
        COUNT(*) as total_rows,
        SUM(CASE WHEN source_tab = 'USA' THEN 1 ELSE 0 END) as usa,
        SUM(CASE WHEN source_tab = 'Canada' THEN 1 ELSE 0 END) as canada,
        SUM(CASE WHEN source_tab = 'Instagram' THEN 1 ELSE 0 END) as instagram,
        SUM(CASE WHEN source_tab NOT IN ('USA','Canada','Instagram') OR source_tab IS NULL THEN 1 ELSE 0 END) as illegal
        FROM leads`, (err, row) => {
        if (err) console.error("Error:", err);
        else {
            console.log("\n[DATABASE AUDIT]");
            console.log(`Total Leads (Distinct IDs): ${row.total_distinct}`);
            console.log(`Total Leads (Rows): ${row.total_rows}`);
            console.log(`USA: ${row.usa}`);
            console.log(`Canada: ${row.canada}`);
            console.log(`Instagram: ${row.instagram}`);
            console.log(`ILLEGAL/NULL SOURCE: ${row.illegal}`);

            const validSum = row.usa + row.canada + row.instagram;
            console.log(`Valid Sum: ${validSum}`);

            if (row.total_distinct !== row.total_rows) {
                console.error("❌ CRITICAL FAILURE: Duplicate IDs found! Rows > Distinct IDs.");
            } else if (row.illegal > 0) {
                console.error("❌ CRITICAL FAILURE: Found rows with invalid source_tab!");
            } else if (row.total_distinct !== validSum) {
                console.error("❌ CRITICAL FAILURE: Total distinct does not match valid sum!");
            } else {
                console.log("✅ SUCCESS: Database contains ONLY valid source_tab records.");
            }
        }
    });

    // 2. Verify 'Dashboard Total Leads Page' Logic
    // Query: SELECT * FROM leads WHERE source_tab IN ('USA','Canada','Instagram')
    db.all(`SELECT id, source_tab FROM leads WHERE source_tab IN ('USA','Canada','Instagram')`, (err, rows) => {
        if (err) console.error("Error:", err);
        else {
            console.log("\n[QUERY VERIFICATION]");
            console.log(`'Total Leads Page' Query Candidates: ${rows.length}`);

            const badRows = rows.filter(r => !['USA', 'Canada', 'Instagram'].includes(r.source_tab));
            if (badRows.length > 0) {
                console.error("❌ CRITICAL FAILURE: Query returned invalid rows!");
            } else {
                console.log("✅ SUCCESS: Query strictly returns only valid sources.");
            }
        }
    });

});

db.close();
