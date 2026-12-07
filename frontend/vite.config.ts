import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The browser only ever talks to localhost:5173. Requests to /api are forwarded to Spring Boot,
    // so frontend and API look like one site (no CORS, and the refresh cookie just works).
    // In Docker/Kubernetes, nginx / the Ingress does the same job.
    proxy: {
      '/api': 'http://localhost:8080',
    },
  },
});
