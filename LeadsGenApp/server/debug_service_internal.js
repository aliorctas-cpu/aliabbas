const service = require('./services/googleSheetsService');

// Capture console.log
const originalLog = console.log;
console.log = function (...args) {
    // Only print Canada debug logs or summary
    const msg = args.map(a => typeof a === 'object' ? JSON.stringify(a) : a).join(' ');
    if (msg.includes('Canada') || msg.includes('emails') || msg.includes('Sync Complete')) {
        originalLog.apply(console, args);
    }
};

async function run() {
    try {
        await service.syncLeads();
    } catch (e) {
        console.error(e);
    }
}

run();
