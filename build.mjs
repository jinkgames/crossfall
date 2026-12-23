import { arenas, slug } from './arenas.js'
import { weapons } from './armory.js'
import { handVolume, volumeSize } from './cinema.js'
import { gun } from './models.js'
import { deflateSync } from 'node:zlib'
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { createRequire } from 'node:module'
import { dirname } from 'node:path'
import { build } from 'esbuild'
const req = createRequire(import.meta.url)
const read = (p) => fs.readFileSync(p, 'utf8')
let h = read('shell.html'),
  controller = read('pad.html'),
  notes = read(dirname(req.resolve('three')) + '/../LICENSE')
notes += '\n' + read(dirname(req.resolve('@simplewebauthn/browser')) + '/../LICENSE.md')
for (const [font, weight] of [
  ['anton', 400],
  ['barlow-condensed', 700],
  ['ibm-plex-mono', 500],
]) {
  const p = dirname(req.resolve('@fontsource/' + font + '/index.css'))
  const face = fs.readFileSync(p + '/files/' + font + '-latin-' + weight + '-normal.woff2')
  h = h.replace('@' + font, face.toString('base64'))
  controller = controller.replace('@' + font, face.toString('base64'))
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
// Desktop webviews and static hosts have no account or room service.
const offline = read('dist/index.html')
const local = offline.replace('<html ', '<html data-local ')
fs.mkdirSync('dist/lite', { recursive: true })
fs.writeFileSync('dist/lite/index.html', local)

const install = `<meta name="theme-color" content="#101a1e">
<link rel="manifest" href="./manifest.webmanifest">
<link rel="apple-touch-icon" href="./icon-192.png">
<script>
if ('serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => console.warn('Offline install unavailable'))
</script>`
const appPage = (page) => page.replace('</head>', () => install + '</head>')
const assets = {}
const version = createHash('sha256').update(offline).update(install)
fs.mkdirSync('dist/pwa', { recursive: true })
fs.writeFileSync('dist/pwa/index.html', appPage(local))
function asset(name, mime, body) {
  fs.writeFileSync('dist/pwa/' + name, body)
  if (name !== 'sw.js') version.update(body)
  assets['/' + name] = [mime, body.toString('base64')]
}
asset('manifest.webmanifest', 'application/manifest+json', fs.readFileSync('pwa/manifest.webmanifest'))
for (const size of [192, 512]) {
  const name = 'icon-' + size + '.png'
  asset(name, 'image/png', fs.readFileSync('pwa/' + name))
}
const sw = read('pwa/sw.js')
asset(
  'sw.js',
  'text/javascript',
  Buffer.from(sw.replace('@version', version.update(sw).digest('hex').slice(0, 16))),
)

// A phone that scans the code on screen loads only this small page.
const pad = await build({
  entryPoints: ['pad.js'],
  bundle: true,
  minify: true,
  write: false,
  target: 'es2020',
})
controller = controller.replace('/*SCRIPT*/', () => pad.outputFiles[0].text.replaceAll('</script', '<\\/script'))
assets['/pad.html'] = ['text/html; charset=utf-8', Buffer.from(controller).toString('base64')]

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
  'const GAME_PAGE=' +
    JSON.stringify(appPage(offline)) +
    ', PWA_ASSETS=' +
    JSON.stringify(assets) +
    ';\n' +
    worker.outputFiles[0].text,
)
fs.renameSync(temporary, 'dist/server/index.js')
