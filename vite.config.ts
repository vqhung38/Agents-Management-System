import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': '/src' } },
  // Chunk three.js (~1MB) đã được lazy-load riêng cho không gian 3D
  build: { chunkSizeWarningLimit: 1200 },
})
