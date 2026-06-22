import { defineConfig } from 'vitest/config'

export default defineConfig({
  esbuild: { jsx: 'automatic', jsxImportSource: 'react' },
  test: {
    environment: 'node', // main tests; renderer tests opt into jsdom via a per-file docblock
    setupFiles: ['tests/setup.renderer.ts'],
    coverage: { provider: 'v8' },
  },
})
