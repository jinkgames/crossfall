import * as T from 'three'
import { derivePBRMaps } from './finish.js'

// Four faces share a single texture and material batch. Dark lips and small
// gutters keep neighbouring markings out of lower mip levels.
export function* freight() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const a = c.getContext('2d')
  let seed = 9578
  const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function rect(x, y, w, h, col) {
    a.fillStyle = col
    a.fillRect(x, y, w, h)
  }
  for (let tile = 0; tile < 4; tile++) {
    if (tile) yield
    a.save()
    a.translate((tile % 2) * 512, Math.floor(tile / 2) * 512)
    a.beginPath()
    a.rect(0, 0, 512, 512)
    a.clip()
    rect(0, 0, 512, 512, '#261a11')
    const n = tile === 2 ? 7 : 9
    for (let j = 0; j < n; j++) {
      const w = 504 / n
      a.save()
      a.translate(4 + w * j, 4)
      const base = ['#ad906d', '#b2936f', '#a89370', '#8c774e', '#958568', '#a8825c', '#9c825e'][
        Math.floor(r() * 7)
      ]
      rect(1, 0, w - 2, 504, base)
      const knotX = 8 + (w - 16) * r(),
        knotY = 52 + 401 * r()
      for (let i = 0; i < 65; i++) {
        a.beginPath()
        const u = w * r()
        a.lineWidth = r() * 1.55 + 0.35
        a.strokeStyle = r() < 0.59 ? '#4e270e33' : '#ffeeb135'
        for (let k = 0; k < 520; k += 7) {
          const dx = (u - knotX) * 0.1,
            dy = (k - knotY) * 0.052
          const v =
            u +
            dx * 9 * Math.exp(-0.44 * (dx * dx + dy * dy)) +
            Math.sin(0.08 * u + 0.062 * k) +
            r() * 0.83
          a.lineTo(v, k)
        }
        a.stroke()
      }
      a.fillStyle = '#4529159f'
      a.beginPath()
      a.ellipse(knotX, knotY, 3 + r() * 2, 10 + r() * 6, 0.025, 0, Math.PI * 2)
      a.fill()
      rect(1, 0, 2, 504, '#ffe29a7a')
      rect(w - 4, 0, 3, 504, '#2c1a126b')
      for (let y of [58, 445])
        for (let x of [10, w - 11]) {
          rect(x, y, 4, 5, '#372819')
          rect(x + 1, y, 3, 1.5, '#edd1aa')
        }
      a.restore()
    }
    const dark = '#352c22',
      pale = '#e8ddb0'
    if (tile !== 3) {
      a.save()
      a.translate(79, 91)
      a.rotate((r() - 0.5) * 0.061)
      a.globalAlpha = 0.84
      a.fillStyle = tile === 1 ? pale : dark
      a.font = '900 60px Arial'
      a.fillText(['07', 'N4', '12'][tile], 0, 45)
      a.font = 'bold 19px monospace'
      a.fillText(['MILL', 'QUAY', 'WEST'][tile], 2, 70)
      a.restore()
      for (let x of [370, 400]) {
        rect(x, 341, 7, 43, dark)
        for (let j = 0; j < 13; j++) rect(x + 2 - j, 331 + j, 2 * j, 1, dark)
      }
      rect(360, 390, 59, 5, dark)
    }
    for (let i = 0; i < 28; i++) {
      const shade = 'rgba(37,25,16,' + 0.065 * (1 - i / 28) + ')'
      for (let y of [32 + i, 479 - i])
        rect(0, y, 512, 1, 'rgba(29,18,10,' + 0.74 * (1 - i / 28) ** 2 + ')')
      for (let x of [29 + i, 482 - i]) rect(x, 0, 1, 512, i < 7 ? '#31211368' : shade)
    }
    for (let i = 0; i < 5200; i++)
      rect(r() * 512, r() * 512, r() * 3, 1 + 6 * r(), i % 2 ? '#211a0c36' : '#fffac42b')
    a.restore()
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const derived = derivePBRMaps(c, { strength: 3.0, roughMin: 0.52, roughMax: 0.95 })
  const opts = { map }
  if (derived) {
    opts.normalMap = derived.normalMap
    opts.normalScale = new T.Vector2(0.85, 0.85)
    opts.roughnessMap = derived.roughnessMap
  }
  return new T.MeshStandardMaterial(opts)
}

export function panels(mesh, variant) {
  const { uv, normal } = mesh.geometry.attributes
  for (let i = 0; i < uv.count; i++) {
    const tile = normal.getY(i) ? 3 : (variant + Number(!!normal.getX(i))) % 3
    uv.setXY(
      i,
      0.5 * (tile % 2) + 0.006 + 0.488 * Number(i % 2),
      0.5 * (1 - Math.floor(tile / 2)) + 0.006 + 0.488 * Number(i % 4 < 2),
    )
  }
}
