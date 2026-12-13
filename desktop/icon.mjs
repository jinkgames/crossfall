import { Resvg } from '@resvg/resvg-js'
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Keep one vector source in the repo. Both icon containers accept PNGs.
function png(size) {
  const svg = readFileSync(new URL('./icon.svg', import.meta.url))
  return new Resvg(svg, { fitTo: { mode: 'width', value: size } }).render().asPng()
}
function icns() {
  function chunk(key, data) {
    const header = Buffer.alloc(8)
    header.write(key)
    header.writeUInt32BE(8 + data.length, 4)
    return Buffer.concat([header, data])
  }
  const images = ['icp4', 'icp5', 'icp6', 'ic07', 'ic08', 'ic09', 'ic10']
  return chunk('icns', Buffer.concat(images.map((key, i) => chunk(key, png(16 << i)))))
}
function ico() {
  const sizes = [16, 20, 24, 32, 40, 48, 64, 128, 256]
  const header = Buffer.alloc(6 + 16 * sizes.length)
  header.writeUInt16LE(1, 2)
  header.writeUInt16LE(sizes.length, 4)
  let start = header.length
  const images = sizes.map((size, i) => {
    const data = png(size)
    const j = 6 + i * 16
    header[j] = header[j + 1] = size % 256
    header.writeUInt16LE(1, j + 4)
    header.writeUInt16LE(32, j + 6)
    header.writeUInt32LE(data.length, j + 8)
    header.writeUInt32LE(start, j + 12)
    start += data.length
    return data
  })
  return Buffer.concat([header, ...images])
}
export function makeIcon(dir, mac) {
  const path = join(dir, mac ? 'Crossfall.icns' : 'Crossfall.ico')
  writeFileSync(path, mac ? icns() : ico())
  return path
}
