// Native fetch


async function createUser() {
    try {
        console.log("Creating standard user...");
        const res = await fetch('http://localhost:3000/auth/register', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                name: 'Standard User',
                email: 'user@leadforge.com',
                password: 'UserPassword123!'
            })
        });

        const data = await res.json();
        if (res.ok) {
            console.log("✅ User created successfully.");
        } else {
            if (data.error === 'Email already exists') {
                console.log("ℹ️ User already exists. Proceeding.");
            } else {
                console.error("❌ Error creating user:", data.error);
            }
        }
    } catch (e) {
        console.error("❌ connectivity error:", e);
    }
}

createUser();
