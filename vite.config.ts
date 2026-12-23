import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
const target = new URL(process.env.VITE_API_PROXY_TARGET || 'http://localhost:3000')
if (target.protocol !== 'https:' && !(target.protocol === 'http:' && ['localhost','127.0.0.1','[::1]'].includes(target.hostname))) throw new Error('API proxy requires HTTPS or a local backend')
export default defineConfig({plugins:[react()],server:{proxy:{'/api':{target:target.href,changeOrigin:true}}}})
