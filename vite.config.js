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
      // Faza 2: WebSocket/SockJS przez ten sam origin – ciasteczka sesyjne
      // (ao_access HttpOnly) idą w handshake, sesja STOMP uwierzytelnia się na backendzie.
      '/ws': {
        target: 'http://localhost:8080',
        changeOrigin: true,
        secure: false,
        ws: true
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
