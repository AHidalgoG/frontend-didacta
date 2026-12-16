import { cp, readFile, writeFile } from 'node:fs/promises'

// The development and production entry points share the same HTML shell.
const entry = await readFile('index.html', 'utf8')
const development = process.argv.includes('--dev')
const output = development ? '.vite/dev' : 'dist'
await cp('public', output, {recursive: true})
let compiledEntry = entry
  .replace('</title>', '</title>\n    <link rel="stylesheet" href="/assets/app.css">')
  .replace('src="/src/main.tsx"', 'src="/assets/app.js"')
if (development) {
  compiledEntry = compiledEntry.replace('</head>', '    <meta name="didacta-api" content="http://127.0.0.1:8000/api">\n  </head>')
}
await writeFile(output + '/index.html', compiledEntry)

