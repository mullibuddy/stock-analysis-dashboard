import { defineConfig } from 'vitest/config'
import path from 'path'

export default defineConfig({
  test: {
    environment: 'node',
    globals: true,
    // Use vmThreads pool to avoid fork worker timeout on paths containing spaces
    pool: 'vmThreads',
    // Only run tests within this project's src directory (excludes sibling projects)
    include: ['src/**/*.test.ts', 'src/**/*.spec.ts'],
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
})
