import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 1200,
  },
  // Konfiguracja Vitest: globalne matchery jest-dom + automatyczny cleanup RTL.
  // jsdom domyślnie dla wszystkich testów (pliki z @vitest-environment node mogą to nadpisać).
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/test-setup.js',
  },
})
