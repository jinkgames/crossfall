// Local two-browser preview with the same schema and request handler as the Site.
import http from 'node:http'
import { adapter } from './scripts/db.mjs'
import fs from 'node:fs'
import { duel } from './worker.js'
http
  .createServer(async (req, res) => {
    try {
      if (req.url != '/duel') {
        res.setHeader('Content-Type', 'text/html')
        res.end(fs.readFileSync('dist/index.html'))
        return
      }
      let data = ''
      for await (const chunk of req) data += chunk
      let r = await duel(
        new Request('http://' + req.headers.host + req.url, {
          method: req.method,
          headers: req.headers,
          body: data,
        }),
        adapter,
      )
      res.writeHead(r.status, Object.fromEntries(r.headers))
      res.end(await r.text())
    } catch (e) {
      console.error(e.message)
      res.writeHead(500)
      res.end()
    }
  })
  .listen(8731, '127.0.0.1', () => console.log('http://127.0.0.1:8731'))
