import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// The site is published at https://<user>.github.io/react-ecommerce-store/, a sub-path of the domain.
const BASE_PATH = '/react-ecommerce-store/'

/**
 * GitHub Pages answers every unknown path with 404.html. Shipping a copy of
 * index.html under that name makes deep links such as /shop?category=desk boot
 * the app, and React Router then renders the requested route.
 */
function githubPagesFallback() {
  return {
    name: 'github-pages-fallback',
    apply: 'build',
    writeBundle(options) {
      copyFileSync(resolve(options.dir, 'index.html'), resolve(options.dir, '404.html'))
    },
  }
}

export default defineConfig({
  base: BASE_PATH,
  plugins: [react(), tailwindcss(), githubPagesFallback()],
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.js',
    restoreMocks: true,
    // The user-flow tests render the whole app; leave room for a slow machine.
    testTimeout: 20000,
  },
})
