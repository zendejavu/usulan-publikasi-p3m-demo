import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// SPA ringan: satu halaman, tanpa router tambahan.
export default defineConfig({
  base: '/usulan-publikasi-p3m-demo/',
  plugins: [react()],
  server: { port: 5173, host: true },
})
