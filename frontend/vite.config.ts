import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const proxy = { '/api': { target: process.env.BACKEND_URL || 'http://localhost:8080', changeOrigin: true } }
export default defineConfig({ base: process.env.VITE_BASE_PATH || '/', plugins: [react()], server: { proxy }, preview: { proxy } })
