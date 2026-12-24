// בונה את ההדגמה לקובץ HTML אחד: node prototype/quiz-screens/build.mjs
import react from '@vitejs/plugin-react'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { build } from 'vite'
const root = new URL('.', import.meta.url).pathname
const out = `${root}dist/`
await build({ root, configFile: false, base: './', plugins: [react()], logLevel: 'warn', build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 10_000_000, cssCodeSplit: false, modulePreload: false } })
const files = readdirSync(`${out}assets`)
const read = (ext) => files.filter((f) => f.endsWith(ext)).map((f) => readFileSync(`${out}assets/${f}`, 'utf8')).join('\n')
let html = readFileSync(`${out}index.html`, 'utf8')
html = html.replace(/<script type="module"[^>]*><\/script>\s*/g, '').replace(/<link rel="stylesheet"[^>]*>\s*/g, '')
html = html.replace('</head>', () => `<style>${read('.css')}</style></head>`)
html = html.replace('</body>', () => `<script type="module">${read('.js').replaceAll('</script', '<\\/script')}</script></body>`)
writeFileSync(`${out}quiz-screens.html`, html)
console.log(Math.round(html.length / 1024), 'KB')
