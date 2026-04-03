import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
    plugins: [react({
        include: '**/*.{ts,tsx}',
        babel: {
            plugins: []
        }
    })],
    base: '/', // Root path for web deployment
    build: {
        outDir: 'dist',
        assetsDir: 'assets',
        rollupOptions: {
            output: {
                manualChunks: {
                    vendor: ['react', 'react-dom'],
                    charts: ['chart.js', 'react-chartjs-2']
                }
            }
        }
    },
    server: {
        host: true,
        port: 3000
    }
});