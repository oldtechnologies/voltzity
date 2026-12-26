import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  envDir: '../../',
  clearScreen: false,
  server: {
    port: 1421,
    strictPort: true,
  },
  test: {
    globals: true,
    environment: 'node',
  },
});
