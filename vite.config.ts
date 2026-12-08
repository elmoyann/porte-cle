import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Project Pages live at https://<user>.github.io/porte-cle/
export default defineConfig({
  plugins: [react()],
  base: '/porte-cle/',
})
