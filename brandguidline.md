You are now in FULL EXECUTION MODE. Build the Lead Generation SaaS app from scratch using the following brand guidelines:

BRAND:
- Name: LeadForge
- Tagline: “All your lead generation tools. One control panel.”
- Colors: Dark Blue #0F172A (primary), Accent Blue #2563EB (actions), Slate Gray #334155 (text), Light Gray #F8FAFC (background), Success #16A34A, Warning #F59E0B, Error #DC2626
- Font: Inter, system-ui fallback
- Layout: Sidebar navigation (left), Top bar for page title/actions, Card-based dashboard sections, Tables for data-heavy views
- Tone: Direct, neutral, instructional

STRICT RULES:
- Do not ask permission to run commands
- Do not probe ports or search for files
- Automatically create any missing files or folders
- Fix dependency issues silently
- Run servers automatically
- Stop only when the app shell is running and accessible in browser at http://localhost:5173

PROJECT STRUCTURE TO CREATE:

LeadsGenApp/
├── server/
│   ├── index.js
│   ├── db.js
│   ├── routes/
│   │   ├── leads.js
│   │   └── webhook.js
│   └── middleware/
│       └── auth.js
├── web/
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── pages/
│   │   │   ├── Dashboard.jsx
│   │   │   ├── Leads.jsx
│   │   │   └── Logs.jsx
│   │   └── components/
│   │       ├── Sidebar.jsx
│   │       ├── Topbar.jsx
│   │       ├── Card.jsx
│   │       └── Table.jsx
│   └── index.html
├── package.json
└── README.md

APP SHELL REQUIREMENTS:
1. Frontend:
   - Sidebar with navigation: Dashboard, Leads, Logs (admin only)
   - Topbar with app name, tagline, user profile placeholder
   - Default cards on dashboard: Total Leads, Leads Today, Webhook Status
   - Tables with headers, pagination, and sorting placeholders
   - Use brand colors and Inter font

2. Backend:
   - Node.js + Express
   - SQLite database
   - Routes: /leads, /logs, /webhook/location-based-leads
   - Role-based middleware: Admin / Viewer
   - Health check route: /health returns OK

3. Webhook (Location-Based Leads tool):
   - Fields: Industry, City, State, Country (USA/Canada only)
   - Saves data to SQLite
   - Logs every submission

4. Behavior:
   - Frontend fetches data from backend automatically
   - Submitting webhook shows live update in Leads table
   - Admin can view Logs
   - Toast notifications for success/failure
   - Inline validation for forms

EXECUTION ORDER:
1. Initialize Node project & install dependencies (Express, SQLite, CORS)
2. Create backend with routes, middleware, and SQLite schema
3. Build frontend with Vite + React + Tailwind
4. Implement Sidebar, Topbar, Dashboard cards, Leads table
5. Connect frontend to backend APIs
6. Implement webhook endpoint for Location-Based Leads tool
7. Start backend server (port 3000) and frontend server (port 5173)
8. Open browser at http://localhost:5173

STOP CONDITION:
- UI loads successfully
- Sidebar, Topbar, Dashboard visible
- Leads page loads
- Webhook endpoint functional
- Toast notifications and inline validation working
- Server running and listening on port 3000
- No permission prompts appear

Begin execution immediately.
