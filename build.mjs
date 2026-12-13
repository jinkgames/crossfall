import { arenas, slug } from './arenas.js'
import { weapons } from './armory.js'
import { handVolume, volumeSize } from './cinema.js'
import { gun } from './models.js'
import { deflateSync } from 'node:zlib'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { build } from 'esbuild'
const req = createRequire(import.meta.url)
const read = (p) => fs.readFileSync(p, 'utf8')
let h = read('shell.html'),
  notes = read(dirname(req.resolve('three')) + '/../LICENSE')
notes += '\n' + read(dirname(req.resolve('@simplewebauthn/browser')) + '/../LICENSE.md')
for (const [font, weight] of [
  ['anton', 400],
  ['barlow-condensed', 700],
  ['ibm-plex-mono', 500],
]) {
  const p = dirname(req.resolve('@fontsource/' + font + '/index.css'))
  h = h.replace(
    '@' + font,
    fs.readFileSync(p + '/files/' + font + '-latin-' + weight + '-normal.woff2').toString('base64'),
  )
  notes += '\n' + read(p + '/LICENSE')
}
const result = await build({
  entryPoints: ['game.js'],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2020',
})
const previews = arenas
  .map(slug)
  .map((id) => fs.readFileSync('screens/previews/level-' + id + '.jpg').toString('base64'))
  .join(',')
// The close-up shadows are fixed in model space. Interleave corresponding
// cells so deflate can share the identical hands and sleeves across items.
const renderer = fs.readFileSync('scripts/renderer.wasm')
const engine = new WebAssembly.Instance(new WebAssembly.Module(renderer), {
  gpu: { target() {}, geometry() {}, pass() {} },
}).exports
const cells = Buffer.alloc(weapons.length * volumeSize)
for (const i of weapons.keys()) {
  const field = handVolume(engine, gun(i).children[0].geometry)
  for (let j = 0; j < field.length; j++) cells[i + j * weapons.length] = field[j]
}
const js = result.outputFiles[0].text
  .replace('@level_previews', previews)
  .replace('@renderer_binary', renderer.toString('base64'))
  .replace('@hand_volumes', deflateSync(cells, { level: 9 }).toString('base64'))
  .replace('@sky', fs.readFileSync('sky.jpg').toString('base64'))
  .replaceAll('</script', '<\\/script')
fs.mkdirSync('dist', { recursive: true })
fs.writeFileSync(
  'dist/index.html',
  h.replace('@cover', fs.readFileSync('cover.jpg').toString('base64')).replace('/*SCRIPT*/', () => js) +
    '\n<!--\n' +
    notes.replaceAll('-->', '-- >') +
    '\n-->',
)
fs.mkdirSync('dist/server', { recursive: true })
fs.mkdirSync('dist/.openai', { recursive: true })
if (fs.existsSync('.openai/hosting.json'))
  fs.copyFileSync('.openai/hosting.json', 'dist/.openai/hosting.json')
else fs.writeFileSync('dist/.openai/hosting.json', JSON.stringify({ d1: 'DB' }))
fs.cpSync('drizzle', 'dist/drizzle', { recursive: true })
const worker = await build({
  entryPoints: ['worker.js'],
  bundle: true,
  format: 'esm',
  minify: true,
  write: false,
  target: 'es2020',
})
// Publish the game and Worker together. A running preview sees either
// complete release while a new bundle is being written.
const temporary = 'dist/server/index.' + process.pid + '.tmp'
fs.writeFileSync(
  temporary,
  'const GAME_PAGE=' + JSON.stringify(read('dist/index.html')) + ';\n' + worker.outputFiles[0].text,
)
fs.renameSync(temporary, 'dist/server/index.js')
