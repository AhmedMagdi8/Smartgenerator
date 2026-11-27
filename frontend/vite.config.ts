import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  server: {
    host: 'localhost',
    strictPort: true,
    proxy: {
      '/auth/': process.env.AUTH_API_TARGET ?? 'http://127.0.0.1:3000',
    },
  },
  preview: {
    port: 5173,
  },
})
