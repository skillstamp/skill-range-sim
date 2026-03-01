import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: '/skill-range-sim/', // GitHub Pages base path
  server: {
    host: true, // expose on local network for mobile testing
  },
})
