import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  // כתובות יחסיות, כדי שהאתר יעבוד גם בתת־תיקייה של GitHub Pages
  base: './',
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 900,
    // הספריות בקובץ נפרד: הן כמעט לא משתנות, ולכן אחרי עדכון של האתר הטלפון לא מוריד אותן שוב
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: 'libs', test: /node_modules/ }] } } },
  },
  test: {
    projects: [
      { test: { name: 'unit', include: ['tests/**/*.test.ts'], exclude: ['tests/rules.test.ts'] } },
      { test: { name: 'rules', include: ['tests/rules.test.ts'], fileParallelism: false } },
    ],
  },
})
