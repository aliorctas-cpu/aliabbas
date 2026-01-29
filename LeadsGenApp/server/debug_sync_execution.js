const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });
const googleSheetsService = require('./services/googleSheetsService');

// Mock specific console logs to see them clearly if environment swallows them, 
// though standard node run should show them.
console.log("=== STARTING DEBUG SYNC ===");

(async () => {
    try {
        const result = await googleSheetsService.syncLeads();
        console.log("=== SYNC RESULT ===");
        console.log(JSON.stringify(result, null, 2));
    } catch (error) {
        console.error("=== SYNC ERROR ===");
        console.error(error);
    }
})();
