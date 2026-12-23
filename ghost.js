// A finished run, small enough to travel inside a challenge link. Each sample is
// four bytes: where the player stood and which way they faced.
const most = 240
const turn = Math.PI * 2
const pack = (v, low, high) => Math.round(Math.max(0, Math.min(1, (v - low) / (high - low))) * 255)
const unpack = (n, low, high) => low + (n / 255) * (high - low)
const heading = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))

export function recorder() {
  let every = 1,
    samples = []
  return {
    // Times are in quarter seconds. A long run keeps every second sample instead of growing.
    add(seconds, { p, yaw }) {
      if (seconds * 4 < samples.length * every) return
      samples.push([pack(p.x, -22, 22), pack(p.y, 0, 14), pack(p.z, -29, 29), Math.round((yaw / turn) * 256) & 255])
      if (samples.length > most) {
        samples = samples.filter((_, i) => i % 2 === 0)
        every *= 2
      }
    },
    get text() {
      return btoa(String.fromCharCode(every, ...samples.flat()))
        .replaceAll('+', '-')
        .replaceAll('/', '_')
        .replaceAll('=', '')
    },
  }
}

export function ghostRun(text) {
  if (!/^[\w-]{7,1290}$/.test(text)) return null
  let bytes
  try {
    bytes = Array.from(atob(text.replaceAll('-', '+').replaceAll('_', '/')), (c) => c.charCodeAt(0))
  } catch {
    return null
  }
  const [every, ...rest] = bytes
  if (!every || rest.length % 4) return null
  const points = []
  for (let i = 0; i < rest.length; i += 4)
    points.push({
      x: unpack(rest[i], -22, 22),
      y: unpack(rest[i + 1], 0, 14),
      z: unpack(rest[i + 2], -29, 29),
      yaw: (rest[i + 3] / 256) * turn,
    })
  const step = every / 4
  return {
    text,
    // Where the ghost is after this many seconds, or nothing once its run is over.
    at(seconds) {
      const i = Math.floor(seconds / step),
        from = points[i],
        to = points[i + 1]
      if (!from || !to) return null
      const speed = Math.hypot(to.x - from.x, to.z - from.z) / step
      // Nobody runs this fast. It's a respawn, so stay put and then appear there.
      const k = speed > 9 ? 0 : seconds / step - i
      return {
        x: from.x + (to.x - from.x) * k,
        y: from.y + (to.y - from.y) * k,
        z: from.z + (to.z - from.z) * k,
        yaw: from.yaw + heading(from.yaw, to.yaw) * k,
        speed: speed > 9 ? 0 : speed,
      }
    },
  }
}
