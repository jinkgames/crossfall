import * as T from 'three'
import { loft } from './models.js'

// Paint directly onto the curved face. Three lids on one strip keep
// the lashes, reflections and brows together through a blink.
export function portrait(g, skin, blush, hair) {
  const size = 384
  const c = document.createElement('canvas')
  c.width = size * 3
  c.height = size
  const a = c.getContext('2d')
  const color = (n) => '#' + n.toString(16).padStart(6, '0')
  const disk = (x, y, w, h, paint) => {
    a.fillStyle = paint
    a.beginPath()
    a.ellipse(x, y, w, h, 0, 0, 2 * Math.PI)
    a.fill()
  }
  function shade(x, y, r, core) {
    const fill = a.createRadialGradient(x, y, 0, x, y, r)
    fill.addColorStop(0, core)
    fill.addColorStop(1, core.slice(0, 7) + '00')
    disk(x, y, r, r, fill)
  }
  function stroke(path, paint, w) {
    a.strokeStyle = paint
    a.lineCap = 'round'
    a.lineWidth = w
    a.stroke(new Path2D(path))
  }
  for (let i = 0; i < 3; i++) {
    a.setTransform(size / 400, 0, 0, size / 400, size * (i + 0.5), 0)
    a.fillStyle = color(skin)
    a.fillRect(-200, 0, 400, 400)
    shade(0, 123, 197, '#ffe6c933')
    for (let s of [-1, 1]) {
      a.save()
      a.scale(s, 1)
      shade(113, 260, 55, '#f254417e')
      shade(99, 249, 41, color(blush) + '99')
      for (let [x, y] of [
        [87, 255],
        [101, 246],
        [114, 256],
        [122, 241],
        [133, 251],
      ])
        disk(x, y, 2.33, 2.2, '#76352d9c')
      stroke('M 50 143 Q 80 124 109 137', hair === 0xcac3de ? '#81537d' : color(hair), 9)
      a.translate(75, 202)
      a.scale(1, i === 0 ? 1 : i === 1 ? 0.51 : 0.21)
      if (i < 2) {
        disk(-1, 0, 34, 40, '#37202c')
        disk(-1, 4, 32.8, 37.19, '#fff4e2')
        const iris = a.createLinearGradient(0, -23, 0, 32)
        iris.addColorStop(0, '#180f20')
        iris.addColorStop(0.65, '#653424')
        iris.addColorStop(1, '#d78536')
        disk(-5, -1, 28, 38, '#33152a')
        disk(-5, -1, 25, 35, iris)
        disk(-6, -5, 19.6, 27, '#190f24')
        stroke('M -15 27 Q -6 32 4 27', '#ffd172bb', 3)
        stroke('M 6 23 L 11 20', '#ffd172bc', 2.8)
        disk(-6 - s * 9, -17, 8.1, 7.8, '#fffdf0')
        disk(-6 + s * 12, 7, 3.7, 3.7, '#ffeddf')
        stroke('M -34 4 C -36 -41 13 -56 32 -13 Q 40 -14 42 -19', '#24162a', 5.9)
        stroke('M 23 -27 Q 29 -24 36 -31', '#24162a', 4.4)
      } else {
        stroke('M -32 8 Q 0 -45 36 5', '#25182a', 28)
      }
      a.restore()
    }
    stroke('M -27 294 Q -8 309 14 302 Q 25 299 30 288', skin === 0x5b3029 ? '#2e1220' : '#642536', 5.6)
    stroke('M -11 311 Q -2 315 9 311', '#ffc199e8', 3.4)
  }
  const face = loft(
    g,
    [
      [0.024, 0, -0.058, 0.022, 0.022],
      [0.032, 0, -0.058, 0.066, 0.066],
      [0.049, 0, -0.046, 0.108, 0.107],
      [0.088, 0, -0.032, 0.159, 0.142],
      [0.142, 0, -0.018, 0.19, 0.172],
      [0.194, 0, -0.012, 0.201, 0.184],
      [0.253, 0, 0, 0.203, 0.194],
      [0.353, 0, 0.002, 0.185, 0.158],
      [0.42, 0, 0, 0.133, 0.12],
    ],
    0xffffff,
    44,
  )
  const { position, uv } = face.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const front = position.getZ(i) < 0
    uv.setXY(i, 0.5 - position.getX(i) / 0.439, front ? position.getY(i) / 0.412 : 0.999)
  }
  const map = (face.material.map = new T.CanvasTexture(c))
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = T.ClampToEdgeWrapping
  map.repeat.x = 1 / 3
  map.anisotropy = 4
  return map
}
