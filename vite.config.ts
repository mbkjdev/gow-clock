import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Fixed port so gow-clock never collides with other local Vite apps (5173)
// and the Supabase redirect URL for local dev stays stable.
const PORT = 5566

export default defineConfig({
  plugins: [react()],
  server: { port: PORT, strictPort: true },
  preview: { port: PORT, strictPort: true },
})
