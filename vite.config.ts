import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// base './' ทำให้ใช้กับ GitHub Pages ได้ไม่ว่าจะตั้งชื่อ repo ว่าอะไร
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
})
