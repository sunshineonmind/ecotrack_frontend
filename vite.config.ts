import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],

  server: {
    proxy: {
      '/api': {
        target: 'http://travelwaste-prod.eu-south-1.elasticbeanstalk.com',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})