import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// הקבצים הארוכים, כל קבוצה בריצה משלה ב־GitHub. כל קובץ אחר, גם חדש, נכנס לבד ל־rest.
const long = {
  questions: ['tests/questions.test.ts'],
  practice: ['tests/practice.test.ts'],
  story: ['tests/story.test.ts', 'tests/chained.test.ts'],
}
const rules = 'tests/rules.test.ts'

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
      ...Object.entries(long).map(([name, include]) => ({ test: { name, include } })),
      { test: { name: 'rest', include: ['tests/**/*.test.ts'], exclude: [rules, ...Object.values(long).flat()] } },
      { test: { name: 'rules', include: [rules], fileParallelism: false } },
    ],
  },
})
