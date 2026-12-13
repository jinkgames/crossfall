// Local game preview using the Worker endpoints and a private SQLite file.
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { database } from './scripts/db.mjs'
import app, { requestLimit } from './worker.js'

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
      if (
        (url.pathname === '/' || url.pathname === '/index.html') &&
        ['GET', 'HEAD'].includes(req.method)
      ) {
        res.writeHead(200, {
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
          'Referrer-Policy': 'no-referrer',
        })
        res.end(fs.readFileSync('dist/index.html'))
        return
      }
      if (req.method !== 'POST') {
        res.writeHead(404).end()
        return
      }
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
        new Request(url, { method: req.method, headers: req.headers, body: Buffer.concat(chunks) }),
        { DB },
      )
      res.writeHead(data.status, Object.fromEntries(data.headers))
      res.end(await data.text())
    } catch (e) {
      console.error('Preview request failed', e.name)
      res.writeHead(500).end()
    }
  })
  .listen(port, '127.0.0.1', () => console.log('http://localhost:' + port))
