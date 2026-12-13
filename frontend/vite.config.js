import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';

export default defineConfig({
  plugins: [vue()],
  server: {
    // During development, send any /api request to the Express server.
    proxy: {
      '/api': 'http://localhost:3000',
    },
  },
});
