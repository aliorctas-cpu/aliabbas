
// Mock Row and Headers from Debug Log
const rawHeaders = ["...", "Emails", "...", "Catagory", "..."];
// Actually let's use a reconstructed realistic array based on indices
// Index 1: Catagory, Index 10: Emails.
const headers = [];
headers[1] = "Catagory";
headers[10] = "Emails";
headers[17] = "Subject For Email";
headers[18] = "Email  body";

const row = [];
row[1] = "Attorney";
row[10] = "info@droitlegal.ca";
row[17] = "Subject";
row[18] = "Body";

// Normalize Function
function normalize(headers) {
    return headers.map(h => (h || '').toLowerCase().trim().replace(/[\s\/]+/g, '_').replace(/[^\w_]/g, ''));
}

const normalizedHeaders = normalize(headers);
console.log("Normalized Headers:", normalizedHeaders);

// Map Function (Copy-Pasted from googleSheetsService.js)
function mapRowToLead(row, headers, toolName, country) {
    const lead = {};
    headers.forEach((header, index) => {
        if (typeof header === 'string' && header.trim() !== '') {
            lead[header] = row[index] || '';
        }
    });

    const getVal = (keys) => {
        for (const k of keys) {
            if (lead[k] !== undefined && lead[k] !== '') return lead[k];
        }
        return '';
    };

    return {
        category: getVal(['catagory', 'category', 'industry', 'business_category', 'niche']),
        email: getVal(['emails', 'recipient_email', 'email', 'email_address', 'contact_email', 'mail']),
        email_body: getVal(['email_body', 'body', 'message', 'template']),
        email_subject: getVal(['subject_for_email', 'subject', 'email_subject', 'subject_line'])
    };
}

const result = mapRowToLead(row, normalizedHeaders, 'Tool', 'Country');
console.log("Result:", result);
