import { weapons } from './armory.js'

// Movement takes most of a host packet. Keep the ten changing numbers
// compact and send a landing only for the first half second of contact.
const surface = ['stone', 'wood', 'metal', 'grass', 'wet', 'air']
const validSurface = (i) => Number.isInteger(i) && i >= 0 && i < surface.length
const round = (x) => Math.round(x * 100) / 100
export function pose(a, item, clock) {
  const p = a.p
  const data = [
    round(p.x),
    round(p.y),
    round(p.z),
    round(a.yaw),
    round(a.pitch),
    round(a.low),
    round(a.speed),
    surface.indexOf(a.surface),
    item,
    a.actions,
  ]
  const impact = a.impact
  if (impact && impact.at - clock < 0.45)
    data.push(impact.at, impact.speed, impact.y, surface.indexOf(impact.surface))
  return data
}
export function motion(data, clock) {
  if (!Array.isArray(data) || (data.length !== 10 && data.length !== 14) || !data.every(Number.isFinite))
    return null
  const [x, y, z, yaw, pitch, low, speed, floor, item, actions, at, force, height, kind] = data
  if (
    !validSurface(floor) ||
    (data.length === 14 && !validSurface(kind)) ||
    !Number.isSafeInteger(actions) ||
    actions < 0 ||
    !Number.isInteger(item) ||
    item < 0 ||
    item >= weapons.length
  )
    return null
  return {
    pos: [x, y, z],
    yaw,
    pitch,
    low,
    speed,
    surface: surface[floor],
    item,
    actions,
    clock,
    impact: at === undefined ? null : { at, speed: force, y: height, surface: surface[kind] },
  }
}

export function playerState(a, item, clock) {
  return {
    pose: pose(a, item, clock),
    hp: a.hp,
    k: a.k,
    d: a.d,
    shield: round(a.shield),
    respawn: round(a.returnIn),
    from: a.lastFrom,
    head: a.lastHead,
    bot: a.bot,
  }
}

export function decodeState(row, clock, hp) {
  if (
    !row ||
    ![row.hp, row.k, row.d, row.from].every(Number.isSafeInteger) ||
    row.hp < 0 ||
    row.hp > hp ||
    row.k < 0 ||
    row.k > 10000 ||
    row.d < 0 ||
    row.d > 10000 ||
    !Number.isFinite(row.shield) ||
    !Number.isFinite(row.respawn)
  )
    return null
  const target = motion(row.pose, clock)
  if (!target) return null
  return { ...row, pose: target }
}
