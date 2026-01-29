const { getLeads } = require('./services/googleSheetsService');

async function test() {
    try {
        console.log("Fetching USA Leads...");
        const usa = await getLeads('Location-Based Leads', 'USA');
        console.log(`✅ Found ${usa.length} USA leads`);
        if (usa.length > 0) console.log("Sample:", usa[0]);

        console.log("\nFetching Canada Leads...");
        const canada = await getLeads('Location-Based Leads', 'Canada');
        console.log(`✅ Found ${canada.length} Canada leads`);

        console.log("\nFetching Instagram Leads...");
        const insta = await getLeads('Instagram Profile Scraper', '');
        console.log(`✅ Found ${insta.length} Instagram leads`);

    } catch (e) {
        console.error("❌ Error:", e);
    }
}

test();
