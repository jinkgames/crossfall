// Local game preview using the Worker endpoints and a private SQLite file.
import http from 'node:http'
import fs from 'node:fs'
import { compileFunction } from 'node:vm'
import path from 'node:path'
import { transform } from 'esbuild'
import { database } from './scripts/db.mjs'

// Load the same self-contained Worker a deployment would run, including
// its HTML. Recompile only after a build, without restarting the listener
// or retaining every previous release in Node's ESM module cache.
const artifact = new URL('./dist/server/index.js', import.meta.url)
let version, building, application

async function load() {
  const { code } = await transform(await fs.promises.readFile(artifact), {
    format: 'cjs',
    target: 'node22',
  })
  const bundle = {}
  // The passkey library installs a global Reflect metadata registry.
  // Keep that registry local to the build so it can be collected with it.
  const registry = Object.create(Reflect)
  const scope = new Proxy(globalThis, {
    get: (target, key) => (key === 'Reflect' ? registry : target[key]),
  })
  compileFunction(code, ['module', 'globalThis', 'Reflect'], { filename: artifact.pathname })(
    bundle,
    scope,
    registry,
  )
  return bundle.exports
}
async function release() {
  const stamp = fs.statSync(artifact).mtimeMs
  if (stamp !== version) {
    version = stamp
    building = load()
  }
  try {
    const next = await building
    if (stamp === version) application = next
    return next
  } catch (err) {
    if (stamp === version) version = undefined
    throw err
  }
}

const port = Number(process.env.PORT || 8731)
const store = process.env.PANE_SCRATCH_DIR || '.crossfall'
const DB = database(process.env.CROSSFALL_DB || path.join(store, 'crossfall-' + port + '.sqlite'))
http
  .createServer(async (req, res) => {
    try {
      if (!['127.0.0.1', 'localhost'].some((host) => req.headers.host === host + ':' + port)) {
        res.writeHead(403).end()
        return
      }
      const url = new URL('http://' + req.headers.host + req.url)
      const post = req.method === 'POST'
      if (
        !post &&
        !(['GET', 'HEAD'].includes(req.method) && ['/', '/index.html'].includes(url.pathname))
      ) {
        res.writeHead(404).end()
        return
      }
      // Players already in a match can keep talking to the previous
      // service while the first request for a new page loads its bundle.
      const { default: app, requestLimit } = post && application ? application : await release()
      const chunks = []
      let size = 0
      for await (const chunk of req) {
        size += chunk.length
        if (size > requestLimit) {
          res.writeHead(413).end()
          return
        }
        chunks.push(chunk)
      }
      const data = await app.fetch(
        new Request(url, {
          method: req.method,
          headers: req.headers,
          body: post ? Buffer.concat(chunks) : undefined,
        }),
        { DB },
      )
      res.writeHead(data.status, Object.fromEntries(data.headers))
      res.end(req.method === 'HEAD' ? undefined : Buffer.from(await data.arrayBuffer()))
    } catch (e) {
      console.error('Preview request failed', e.name)
      res.writeHead(500).end()
    }
  })
  .listen(port, '127.0.0.1', () => console.log('http://localhost:' + port))
