// QR codes for short links: byte mode, medium error correction, versions 1 to 9 (180 bytes).
// Each row: error bytes per block, then [blocks, data bytes] groups.
const versions = [
  [10, [1, 16]],
  [16, [1, 28]],
  [26, [1, 44]],
  [18, [2, 32]],
  [24, [2, 43]],
  [16, [4, 27]],
  [18, [4, 31]],
  [22, [2, 38], [2, 39]],
  [22, [3, 36], [2, 37]],
]
const exp = [],
  log = []
for (let i = 0, x = 1; i < 255; i++) {
  exp[i] = exp[i + 255] = x
  log[x] = i
  x = (x << 1) ^ (x > 127 ? 0x11d : 0)
}
function remainder(data, n) {
  let poly = [1]
  for (let i = 0; i < n; i++) {
    const next = [...poly, 0]
    poly.forEach((c, j) => (next[j + 1] ^= c && exp[log[c] + i]))
    poly = next
  }
  const rest = [...data, ...Array(n).fill(0)]
  for (let i = 0; i < data.length; i++) {
    const lead = rest[i]
    if (lead) poly.forEach((c, j) => (rest[i + j] ^= exp[log[c] + log[lead]]))
  }
  return rest.slice(-n)
}
// Append a BCH check to a value, as the format and version fields do.
function checked(value, poly, bits) {
  let rest = value << bits
  for (let i = 31; i >= bits; i--) if ((rest >>> i) & 1) rest ^= poly << (i - bits)
  return (value << bits) | rest
}
const masks = [
  (x, y) => (x + y) % 2,
  (x, y) => y % 2,
  (x) => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => ((y >> 1) + Math.floor(x / 3)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
]
export function code(text) {
  const bytes = [...new TextEncoder().encode(text)]
  const index = versions.findIndex(([, ...groups]) => groups.reduce((n, [b, d]) => n + b * d, 0) >= bytes.length + 2)
  if (index < 0) throw new Error('Link too long for a code')
  const [ecc, ...groups] = versions[index]
  const total = groups.reduce((n, [b, d]) => n + b * d, 0)
  // Mode 4, an 8-bit length, the text, a terminator, then padding.
  let bits = '0100' + bytes.length.toString(2).padStart(8, '0') + bytes.map((b) => b.toString(2).padStart(8, '0')).join('') + '0000'
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2))
  for (let i = 0; data.length < total; i++) data.push(i % 2 ? 0x11 : 0xec)
  const blocks = []
  let at = 0
  for (const [count, size] of groups)
    for (let i = 0; i < count; i++) blocks.push(data.slice(at, (at += size)))
  const checks = blocks.map((b) => remainder(b, ecc))
  const stream = []
  for (const list of [blocks, checks])
    for (let i = 0; i < Math.max(...list.map((b) => b.length)); i++)
      for (const b of list) if (i < b.length) stream.push(b[i])

  const version = index + 1,
    n = 17 + 4 * version
  const grid = Array.from({ length: n }, () => Array(n).fill(null))
  const set = (x, y, v) => {
    if (x >= 0 && y >= 0 && x < n && y < n) grid[y][x] = +!!v
  }
  const square = (cx, cy, r, dark) => {
    for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) set(cx + x, cy + y, dark(Math.max(Math.abs(x), Math.abs(y))))
  }
  for (let i = 0; i < n; i++) {
    set(6, i, i % 2 === 0)
    set(i, 6, i % 2 === 0)
  }
  for (const [x, y] of [[3, 3], [n - 4, 3], [3, n - 4]]) square(x, y, 4, (d) => d !== 2 && d !== 4)
  if (version > 1) {
    const last = n - 7,
      spots = version < 7 ? [6, last] : [6, (6 + last) / 2, last]
    for (const x of spots)
      for (const y of spots)
        if (!((x === 6 && y === 6) || (x === 6 && y === last) || (x === last && y === 6))) square(x, y, 2, (d) => d !== 1)
  }
  const format = (mask) => {
    // Medium correction is level 0.
    const f = checked(mask, 0x537, 10) ^ 0x5412
    const bit = (i) => (f >> i) & 1
    for (let i = 0; i < 6; i++) set(8, i, bit(i))
    set(8, 7, bit(6))
    set(8, 8, bit(7))
    set(7, 8, bit(8))
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i))
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i))
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i))
    set(8, n - 8, 1)
  }
  format(0)
  if (version > 6) {
    const v = checked(version, 0x1f25, 12)
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + (i % 3),
        b = Math.floor(i / 3)
      set(a, b, (v >> i) & 1)
      set(b, a, (v >> i) & 1)
    }
  }
  const cells = []
  for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--
    for (let i = 0; i < n; i++)
      for (const x of [right, right - 1]) {
        const y = up ? n - 1 - i : i
        if (grid[y][x] === null) cells.push([x, y])
      }
  }
  const paint = (mask) => {
    cells.forEach(([x, y], i) => {
      const bit = ((stream[i >> 3] ?? 0) >> (7 - (i % 8))) & 1
      grid[y][x] = bit ^ +!masks[mask](x, y)
    })
    format(mask)
  }
  // Pick the mask with the fewest runs, blocks and finder lookalikes.
  const penalty = () => {
    let score = 0,
      dark = 0
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) {
        dark += grid[y][x]
        if (x && y && new Set([grid[y][x], grid[y - 1][x], grid[y][x - 1], grid[y - 1][x - 1]]).size === 1) score += 3
      }
    for (const lines of [grid, grid[0].map((_, x) => grid.map((row) => row[x]))])
      for (const line of lines) {
        const s = line.join('')
        for (const run of s.match(/0{5,}|1{5,}/g) ?? []) score += run.length - 2
        score += 40 * (s.match(/(?=00001011101|10111010000)/g)?.length ?? 0)
      }
    return score + 10 * Math.floor(Math.abs((dark / n / n) * 20 - 10))
  }
  let best = 0,
    least = Infinity
  for (let mask = 0; mask < 8; mask++) {
    paint(mask)
    const score = penalty()
    if (score < least) {
      least = score
      best = mask
    }
  }
  paint(best)
  return grid
}
export function drawCode(canvas, text) {
  const grid = code(text),
    n = grid.length + 8,
    scale = Math.ceil(400 / n)
  canvas.width = canvas.height = n * scale
  const c = canvas.getContext('2d')
  c.fillStyle = '#fff'
  c.fillRect(0, 0, canvas.width, canvas.width)
  c.fillStyle = '#071017'
  grid.forEach((row, y) => row.forEach((on, x) => on && c.fillRect((x + 4) * scale, (y + 4) * scale, scale, scale)))
}
