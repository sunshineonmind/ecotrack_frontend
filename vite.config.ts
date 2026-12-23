import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Use a local test backend by default. Never forward admin credentials to a remote HTTP origin.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000',
        changeOrigin: true,
        configure: proxy => {
          proxy.on('proxyReq', (request) => {
            const target = new URL(process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000')
            if (target.protocol !== 'https:' && !['localhost', '127.0.0.1', '[::1]'].includes(target.hostname)) {
              request.removeHeader('authorization')
            }
          })
        },
      },
    },
  },
})
