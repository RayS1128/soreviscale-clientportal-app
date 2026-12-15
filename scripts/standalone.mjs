import { mkdir, writeFile, readFile } from 'node:fs/promises'
import { build } from 'vite'

const bundle = await build({
  logLevel: 'error',
  build: { write: false, assetsInlineLimit: 2_000_000 },
})
const outputs = bundle.output
const js = outputs.find(file => file.type === 'chunk').code
const css = outputs.find(file => file.fileName.endsWith('.css')).source
const fontLicense = await readFile('node_modules/@fontsource-variable/inter/LICENSE', 'utf8')
let html = outputs.find(file => file.fileName === 'index.html').source
  .replace(/<script type="module".*?<\/script>/, () => '<script type="module">' + js.replaceAll('</script', '<\\/script') + '</script>')
  .replace(/<link rel="stylesheet"[^>]*>/, () => '<style>/* ' + fontLicense + ' */\n' + css + '</style>')
for (const file of outputs.filter(f => f.fileName.endsWith('.png'))) {
  html = html.replaceAll('/'+file.fileName, 'data:image/png;base64,'+Buffer.from(file.source).toString('base64'))
}
if (html.includes('/assets/')) throw Error('Offline preview still has an external asset')
await mkdir('preview', {recursive:true})
await writeFile('preview/Sorevi-Portal.html', html)
console.log('Wrote preview/Sorevi-Portal.html')
