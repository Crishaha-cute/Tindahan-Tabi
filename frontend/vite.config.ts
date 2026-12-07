import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5174,
    allowedHosts: [
      'hirudinoid-nonprosperously-gertha.ngrok-free.dev',
      'swell-amused-handsfree.ngrok-free.dev',
    ],
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8000',
      },
      '/sanctum': {
        target: 'http://127.0.0.1:8000',
      },
      '/auth': {
        target: 'http://127.0.0.1:8000',
      },
      '/storage': {
        target: 'http://127.0.0.1:8000',
      },
    },
  },
})