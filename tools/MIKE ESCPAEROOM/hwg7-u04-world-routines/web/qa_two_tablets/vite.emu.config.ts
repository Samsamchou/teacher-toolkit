import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { emuPreview } from './functions/emu-preview'
export default defineConfig({ plugins: [react(), emuPreview()], server: { host: '127.0.0.1', port: 3001, strictPort: true } })
