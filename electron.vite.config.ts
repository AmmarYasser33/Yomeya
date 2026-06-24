import { defineConfig, externalizeDepsPlugin } from 'electron-vite'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Dev server only: React Fast-Refresh injects an inline <script> preamble that
// the shipped CSP (no inline scripts) blocks, which throws before React mounts
// and leaves a blank window. Relax script/connect for the served HTML here;
// `apply: 'serve'` keeps the built index.html's strict policy untouched.
const devCsp = (): Plugin => ({
  name: 'dev-csp',
  apply: 'serve',
  transformIndexHtml: (html) =>
    html.replace(
      /<meta http-equiv="Content-Security-Policy"[^>]*>/,
      "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; connect-src 'self' ws://localhost:* http://localhost:* ws://127.0.0.1:* http://127.0.0.1:*; img-src 'self' data:; style-src 'self' 'unsafe-inline'; font-src 'self'\" />",
    ),
})

export default defineConfig({
  main: {
    plugins: [externalizeDepsPlugin()],
  },
  preload: {
    // electron-trpc must be bundled, not externalized: a sandboxed preload
    // (`sandbox: true`) can't `require` node_modules at runtime, only Electron
    // built-ins. Its `main` entry needs only `require("electron")`, so bundling
    // it leaves a sandbox-safe preload. Externalizing it = blank window.
    plugins: [externalizeDepsPlugin({ exclude: ['electron-trpc'] })],
  },
  renderer: {
    plugins: [tailwindcss(), react(), devCsp()],
  },
})
