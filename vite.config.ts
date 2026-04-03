import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react({
        // Ensure proper preamble injection for Electron
        include: '**/*.{ts,tsx}',
        babel: {
            plugins: []
        }
    })],
    base: '', // ✅ Empty base for Electron to work with absolute paths
    build: {
        outDir: 'dist',
    },
    server: {
        // Allow ngrok hosts
        host: true,
        allowedHosts: [
            'localhost',
            '.ngrok-free.dev',
            '.ngrok.io'
        ],
        proxy: {
            // Proxy API requests to PHP backend
            '/api': {
                target: 'http://localhost:80', // Default XAMPP/Apache port, change if needed
                changeOrigin: true,
                secure: false
            }
        }
    }
});