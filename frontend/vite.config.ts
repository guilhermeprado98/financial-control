import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/auth': 'http://localhost:4000',
      '/categories': 'http://localhost:4000',
      '/transactions': 'http://localhost:4000',
      '/reports': 'http://localhost:4000',
      '/exchange': 'http://localhost:4000',
      '/api': 'http://localhost:4000',
    },
  },
});
