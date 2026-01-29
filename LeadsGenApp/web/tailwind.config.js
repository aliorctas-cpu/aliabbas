/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                brand: {
                    dark: '#0F172A',
                    blue: '#2563EB',
                    slate: '#334155',
                    light: '#F8FAFC',
                    success: '#16A34A',
                    warning: '#F59E0B',
                    error: '#DC2626',
                }
            }
        },
    },
    plugins: [],
}
