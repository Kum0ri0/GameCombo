import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [vue(), tailwindcss()],
  server: {
    port: 5173,
    // En dev, le front appelle /api/... qui est relayé vers le serveur Node (même origine → cookie de session OK)
    proxy: { '/api': 'http://localhost:3000' },
  },
});
