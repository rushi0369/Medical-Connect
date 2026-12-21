import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    rolldownOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3-')) {
            return 'charts'
          }
          if (id.includes('node_modules/lucide-react')) {
            return 'icons'
          }
          if (id.includes('node_modules/react-router')) {
            return 'router'
          }
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/axios') ||
            id.includes('node_modules/zod') ||
            id.includes('node_modules/socket.io-client') ||
            id.includes('node_modules/react-hook-form')
          ) {
            return 'vendor'
          }
        },
      },
    },
  },
  server: {
    port: 5173,
    // Fail with a clear message if the port is taken. Moving to another port
    // silently would make the backend's CORS check reject every request.
    strictPort: true,
    proxy: {
      '/api': 'http://localhost:5000',
      '/uploads': 'http://localhost:5000',
    },
  },
})
