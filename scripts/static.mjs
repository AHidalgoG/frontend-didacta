import { cp, readFile, writeFile } from 'node:fs/promises'

// The development and production entry points share the same HTML shell.
const entry = await readFile('index.html', 'utf8')
await cp('public', 'dist', {recursive: true})
const productionEntry = entry
  .replace('</title>', '</title>\n    <link rel="stylesheet" href="/assets/app.css">')
  .replace('src="/src/main.tsx"', 'src="/assets/app.js"')
await writeFile('dist/index.html', productionEntry)

