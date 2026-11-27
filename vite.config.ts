import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'

// El sitio se publica en https://melina-mora.github.io/promptcalc/
export default defineConfig({
  base: '/promptcalc/',
  build: {
    // El vocabulario de o200k_base pesa ~2 MB y se descarga recién al usar el cuadro de texto.
    chunkSizeWarningLimit: 2200,
  },
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test-setup.ts'],
  },
})
