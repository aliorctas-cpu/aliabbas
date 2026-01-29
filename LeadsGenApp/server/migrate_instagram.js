const db = require('./db');

const columns = [
    { name: 'instagram_username', type: 'TEXT' },
    { name: 'instagram_followers', type: 'TEXT' },
    { name: 'instagram_profile_url', type: 'TEXT' },
    { name: 'instagram_description', type: 'TEXT' }
];

db.serialize(() => {
    columns.forEach(col => {
        const query = `ALTER TABLE leads ADD COLUMN ${col.name} ${col.type}`;
        db.run(query, (err) => {
            if (err) {
                if (err.message.includes('duplicate column name')) {
                    console.log(`Column ${col.name} already exists.`);
                } else {
                    console.error(`Error adding column ${col.name}:`, err.message);
                }
            } else {
                console.log(`Added column ${col.name}.`);
            }
        });
    });
});
