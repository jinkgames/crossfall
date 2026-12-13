import * as T from 'three'
import { mesh } from './world.js'

// A strip for each dyer's palette. Leave room around the borders for the
// small mip levels seen from the other side of the market.
export function loom(solid) {
  const c = document.createElement('canvas')
  c.width = 1024
  c.height = 512
  const a = c.getContext('2d')
  const loz = (x, y, r, fill) => {
    a.fillStyle = fill
    a.beginPath()
    a.moveTo(x, y - r)
    a.lineTo(x + r, y)
    a.lineTo(x, y + r)
    a.lineTo(x - r, y)
    a.closePath()
    a.fill()
  }
  const palettes = [
    ['#962920', '#ffb441', '#142f48', '#ffe5af'],
    ['#126f72', '#e94f20', '#082a46', '#fff0ad'],
    ['#1c3267', '#e28137', '#0aa4aa', '#fcdd9e'],
    ['#ff9624', '#b62826', '#48303b', '#f9e2ae'],
  ]
  for (const [index, [base, dye, trim, linen]] of palettes.entries()) {
    a.save()
    a.translate(256 * index + 128, 256)
    a.fillStyle = base
    a.fillRect(-128, -256, 256, 512)
    for (const [i, ink] of [trim, dye, trim, linen, trim].entries()) {
      a.strokeStyle = ink
      a.lineWidth = i === 3 ? 2 : 4
      const r = 115 - i * 5
      a.strokeRect(-r, -r - 128, r * 2, (r + 128) * 2)
    }
    for (const s of [-1, 1]) {
      for (let j = -11; j <= 11; j++) loz(105 * s, j * 20, 5, j % 2 ? linen : dye)
      for (let j = -5; j <= 5; j++) loz(20 * j, 233 * s, 4, linen)
    }
    for (let i = -2; i <= 2; i++) {
      const y = i * 88
      if (i % 2) {
        for (const s of [-1, 1]) {
          loz(65 * s, y, 25, dye)
          loz(65 * s, y, 19, trim)
          loz(65 * s, y, 11, linen)
        }
        continue
      }
      const r = i ? 44 : 85
      loz(0, y, r, dye)
      loz(0, y, r - 6, trim)
      for (let j = 0; j < 8; j++) {
        const angle = (j * Math.PI) / 4
        loz(Math.sin(angle) * r * 0.48, y + Math.cos(angle) * r * 0.48, r * 0.158, j % 2 ? dye : linen)
      }
      loz(0, y, r * 0.36, linen)
      loz(0, y, r * 0.285, base)
      loz(0, y, r * 0.13, dye)
    }
    for (let j = -256; j < 256; j += 2) {
      a.fillStyle = j % 4 ? '#00000024' : '#ffffff1c'
      a.fillRect(-128, j, 256, 1)
    }
    a.restore()
  }
  const map = new T.CanvasTexture(c)
  map.anisotropy = 4
  map.colorSpace = T.SRGBColorSpace
  const material = new T.MeshStandardMaterial({ map, side: T.DoubleSide })
  return (x, y, z, w, h, a, tile) => {
    const g = new T.PlaneGeometry(w, h, 16, 5)
    const { position: p, uv } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const u = uv.getX(i),
        v = uv.getY(i)
      uv.setX(i, (tile + u * 0.96 + 0.02) / 4)
      const fold = Math.sin(u * 28 + x) + 0.4 * Math.cos(u * 18 + y)
      p.setZ(i, fold * (0.023 + 0.014 * v))
      p.setY(i, p.getY(i) - 0.064 * Math.sin(Math.PI * u) + fold * 0.019)
    }
    g.computeVertexNormals()
    mesh(g, material, solid, x, y, z).rotation.y = a
  }
}
