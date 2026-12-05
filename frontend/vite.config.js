import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react()],
    server: {
      port: 5173,
      // The site calls /api on its own origin; in development that is forwarded
      // to the API on this machine (cd backend && npm run dev). Point
      // API_PROXY_TARGET somewhere else only on purpose.
      proxy: {
        '/api': { target: env.API_PROXY_TARGET || 'http://localhost:5000', changeOrigin: false },
      },
    },
    build: {
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: { react: ['react', 'react-dom', 'react-router-dom'], motion: ['framer-motion'] },
        },
      },
    },
  };
});
