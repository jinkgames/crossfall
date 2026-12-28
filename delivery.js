import * as T from 'three'
import { group, vec } from './world.js'
import { footShadow } from './models.js'
import { stops, stamp } from './journey.js'
import { carry } from './courier.js'
import { envelope, pip, moth, letterbox } from './letters.js'
import { dispatches } from './dispatches.js'
import { fireflies } from './fireflies.js'
import { postRoute } from './guide-bird.js'
import { postHUD } from './post-hud.js'
import * as fx from './audio.js'

const { smoothstep, clamp } = T.MathUtils
const pi = Math.PI
const greetingTime = 4.7
export function delivery({
  chapter,
  entry,
  duet,
  S,
  save,
  wall,
  route,
  walkable,
  reduced,
  read,
  panel,
  resume,
}) {
  const { title, map } = duet ?? stops[chapter]
  const job = duet ?? dispatches[chapter]
  const p = vec(),
    origin = vec(),
    direction = vec(),
    facing = vec(),
    from = vec(),
    cast = vec()
  let me, root, light, wrist, release, guide, bird, keeper, secret, flock, hud
  let time = 0,
    tick = 0,
    age = 0,
    pulse = 0,
    step = entry === 'replay' ? 0 : clamp(S.post - 4 * chapter, 0, 4)
  let task,
    objects = [],
    target,
    focus,
    active = 0,
    ripple = 10,
    dialog = '',
    spoken = '',
    subtitle = 0,
    until = 0
  const garden = []
  let tending = false,
    scenery
  const glow = [0.015, 0.105, 0.24, 0.43, 1]
  let runningTime = 3.84
  let cut = false
  function endShot() {
    cut = false
    ripple = Math.max(ripple, runningTime)
    until = time + 0.28
    if (duet) {
      say(step === 4 ? job.greeting : task.line)
      age = 0
    }
    guide.release()
  }
  let puzzle, inspection,
    elapsed = 0
  function inspect(target) {
    const token = (inspection = {})
    const exit = () => {
      if (inspection !== token) return
      inspection = null
      puzzle?.close?.()
      puzzle = null
      elapsed = 0
      document.getElementById('hud').hidden = false
      until = time + 0.32
      resume()
    }
    const done = () => {
      if (inspection !== token || token.done || !objects.includes(target)) return
      token.done = true
      collect(target)
      refresh(0)
    }
    panel('puzzle', task.goal, '<div id="riddle"></div>', exit)
    guide.release()
    document.getElementById('hud').hidden = true
    puzzle = task.play({
      actor: target.actor,
      S,
      release,
      root: document.getElementById('riddle'),
      done,
      exit,
      reduced,
    })
  }
  function shot(cam) {
    if (puzzle) return puzzle.camera(cam)
    if (duet) return keeper.shot(cam, step, ripple)
    // Face the resident from the open side of their hiding place. A
    // gentle arc turns the wave of light into a travelling backdrop.
    const at = keeper.root.position
    const k = smoothstep(ripple, 0, runningTime)
    const head = job.portrait ?? 0.82
    p.set(at.x, at.y + head - 0.14 + 0.121 * k, at.z)
    const angle = job.angle + 0.37 * k - 0.23
    direction.set(-Math.sin(angle), 0.126 + 0.121 * (1 - k), -Math.cos(angle)).normalize()
    const distance = Math.min(3.98 - 0.954 * k, wall(p, direction, 5, 0.146) - 0.099)
    cam.position.copy(p).addScaledVector(direction, Math.max(1.199, distance))
    cam.lookAt(p)
    cam.fov = 47 + 14 * clamp(1 - cam.aspect, 0, 1)
    cam.updateProjectionMatrix()
  }
  function say(text, speaker = 'Pip', duration = greetingTime) {
    dialog = text
    spoken = speaker
    subtitle = duration
  }
  function hide(g) {
    g.traverse(release)
    g.removeFromParent()
  }
  function placed(kind, point, range, index, build) {
    const floor = vec(...point)
    const at = floor.clone()
    let actor
    if (build) actor = build(root, index, floor, S)
    else if (kind === 'keeper') actor = keeper
    else if (kind === 'moth') actor = moth(root, index)
    else if (kind === 'box') actor = { root: letterbox(root) }
    else actor = { root: envelope(root, kind === 'secret') }
    at.y += kind === 'keeper' ? (duet ? 1.38 : 0.81) : 1.19
    return { kind, range, index, floor, at, actor, growth: 0, good: false, angle: 0, d: 0, ready: false }
  }
  function begin() {
    age = 0
    if (step === 4 && entry === 'find' && secret) {
      task = { goal: 'Find the blue envelope', action: 'Read', hint: job.clue, narrator: job.name }
      objects = [secret]
      active = 1
      say(job.clue, job.name, 6.5)
      return
    }
    task = job.steps[step] ?? {
      goal: 'Read the reply',
      kind: 'keeper',
      action: 'Read',
      range: duet ? 5.1 : 3.5,
    }
    objects = (task.points || [job.home]).map((point, i) =>
      placed(task.kind, point, task.range, i, task.build),
    )
    active = objects.length
    if (step === 4) say(job.greeting, job.name, 5.28)
    else say(task.line, step || chapter ? 'Pip' : S.name)
  }
  function open(o) {
    me = o.me
    light = o.level.light
    release = o.releaseMesh
    root = group(o.scene)
    wrist = carry(o.weaponScene, S)
    flock = fireflies(root)
    guide = postRoute(me, route, wall, walkable)
    bird = pip(root, S)
    keeper = job.resident(root, S)
    scenery = job.scenery?.(root, job.home, job.angle)
    keeper.root.position.set(...job.home)
    keeper.root.rotation.y = job.angle
    if (!duet) footShadow(root).position.copy(keeper.root.position).y += 0.018
    if (job.secret && !(S.keepsakes & (1 << chapter))) secret = placed('secret', job.secret, 3.35, 0)
    for (const finished of job.steps.slice(0, step)) {
      if (!finished.keep) continue
      for (const [i, point] of finished.points.entries()) {
        const actor = finished.build(root, i, vec(...point), S)
        actor.grow?.(1)
        garden.push(actor)
      }
    }
    hud = postHUD(title, chapter, job)
    begin()
    const [x, y, z, yaw, pitch] = task.start || [...job.home, 0, -0.05]
    me.p.set(x, y, z)
    if (step === 4) {
      me.p.x -= Math.sin(job.angle) * 2.39
      me.p.z -= Math.cos(job.angle) * 2.39
    }
    me.yaw = step === 4 ? job.angle + pi : yaw
    me.pitch = step === 4 ? -0.26 : pitch
    refresh(0)
  }
  function check(obj) {
    const { at, floor, index, actor, kind } = obj
    const g = actor.root
    const offset = 2.281 * index
    if (actor.move) actor.move(tick, at)
    else if (kind === 'moth') {
      const phase = tick * 1.73 + offset
      at.copy(floor)
      at.y += 1.61 + 0.49 * Math.cos(phase * 1.39)
      at.x += 0.862 * Math.sin(phase)
      at.z += 0.634 * Math.cos(phase * 0.742)
    } else if (kind === 'letter' || kind === 'secret')
      at.y = floor.y + (kind === 'secret' ? 1.592 : 1.222) + 0.147 * Math.sin(tick * 2.45)
    const v = direction.subVectors(at, origin)
    obj.d = v.length()
    v.normalize()
    obj.angle = v.dot(facing)
    obj.good = wall(origin, v, obj.d) >= obj.d - 0.052
    obj.ready = obj.good && obj.d < obj.range && (obj.angle > 0.717 || obj.d < 1.65)
    if (!actor.move && actor !== keeper) {
      g.position.copy(at)

      if (kind === 'box') g.rotation.y = pi - 0.16
      else {
        g.rotation.y = Math.atan2(at.x - origin.x, at.z - origin.z)
        if (kind === 'moth') actor.beat(tick, smoothstep(obj.angle, 0.872, 1))
        else {
          g.rotation.z = 0.091 * Math.sin(tick * 2.17) - 0.133
          g.rotation.y += 0.431 * Math.sin(tick * 1.26)
        }
      }
      g.visible = obj.d > 0.32
    }
  }
  function refresh(dt) {
    origin.copy(me.p)
    origin.y += 1.493 - me.low * 0.533
    facing.set(
      -Math.sin(me.yaw) * Math.cos(me.pitch),
      Math.sin(me.pitch),
      -Math.cos(me.yaw) * Math.cos(me.pitch),
    )
    let nearest = Infinity,
      score = -Infinity
    focus = target = null
    for (const obj of objects) {
      check(obj)
      const dist = obj.d + (obj.good ? 0 : 1.7)
      if (dist < nearest) {
        target = obj
        nearest = dist
      }
      const rank = obj.angle - obj.d * 0.03
      if (obj.ready && rank > score) {
        focus = obj
        score = rank
      }
    }
    if (secret && target !== secret) {
      check(secret)
      if (secret.ready && !focus) focus = secret
    }
    guide.follow(focus || target, dt, !reduced.matches)
  }
  let lastHint = -10
  function guidePlayer() {
    if (cut) return
    guide.guide(reduced.matches)
    if (time - lastHint < 1.3) return
    lastHint = time
    if (task.hint && (!subtitle || (spoken === 'Pip' && age > greetingTime)))
      say(task.hint, task.narrator)
    fx.guide()
  }
  function collect(obj) {
    const { kind, actor, at } = obj
    flock.spray(at, kind === 'moth' ? 24 : 55, 2.16)
    if (kind === 'echo') fx.songbell(obj.index)
    else if (kind !== 'tune' && kind !== 'call' && (step !== 4 || obj === secret))
      fx.letter(kind, task.points ? task.points.length - active : 0)
    if (obj === secret) {
      S.keepsakes |= 1 << chapter
      save()
      hide(secret.actor.root)
      secret = null
      if (entry === 'find' && step === 4) {
        begin()
        read(chapter, true)
      } else say(job.note + ' · Added to your journal', 'Hidden letter', 4)
      return
    }
    if (step === 4) {
      read(chapter)
      return
    }
    if (duet?.touch(step, active)) return
    finish(obj)
  }
  function finish(obj) {
    const index = objects.indexOf(obj)
    if (index < 0) return
    const { actor, at } = obj
    if (task.keep) garden.push(actor)
    else if (actor !== keeper) hide(actor.root)
    objects.splice(index, 1)
    if (--active > 0) {
      if (task.passages) say(task.passages[task.points.length - active - 1], task.voice, 3.75)
      return
    }
    from.copy(at)
    ripple = 0
    step++
    if (duet) {
      runningTime = duet.duration[step]
      if (step === 4 && !S.whale) {
        S.whale = 1
        save()
      }
    } else if (stamp(S, chapter, step)) save()
    cut = (duet ? runningTime > 0 : step === 4) && !reduced.matches
    until = time + (cut ? runningTime : step === 4 ? 0.87 : 0.78)
    begin()
    if (step === 4) {
      if (duet && cut) say('Wait. Can you hear it too?', 'Pip', 3.72)
      guide.release()
      flock.spray(at, 75, 4.32)
    }
  }
  function update(dt, hold, press) {
    time += dt
    if (!reduced.matches) tick += dt
    age += dt
    subtitle = Math.max(0, subtitle - dt)
    pulse = Math.max(0, pulse - dt)
    ripple += dt
    refresh(dt)
    for (const actor of garden) actor.follow?.(tick, dt, me, step === 4 ? keeper.root.position : null)
    if (cut) {
      me.pulse = 0
      if (ripple >= runningTime || reduced.matches || (press && ripple > 0.48)) endShot()
      return
    }
    tending = false
    if (duet) {
      if (duet.update(step, dt, say, target)) {
        finish(objects[0])
        refresh(0)
        return
      }
      if (duet.waiting(step) || (step === 2 && duet.listening)) {
        me.pulse = Math.sin((pi * pulse) / 0.674) ** 4
        return
      }
    }
    if ((press || (hold && step !== 4)) && !pulse && time > until) {
      if (focus) {
        if (task.play && focus !== secret) {
          if (press) inspect(focus)
          return
        }
        cast.copy(focus.at)
        if (task.hold && focus !== secret) {
          const prev = focus.growth
          focus.growth = Math.min(1, prev + dt / task.hold + (press ? 0.18 : 0))
          if (!prev || Math.floor(focus.growth * 4) !== Math.floor(prev * 4))
            fx.tone(432 + Math.floor(focus.growth * 4) * 96, 0.36, 0.074)
          focus.actor.grow(focus.growth)
          tending = focus.growth < 1
        }
        if (!tending) {
          pulse = 0.674
          collect(focus)
          refresh(0)
        }
      } else {
        pulse = 0.674
        cast.copy(origin).addScaledVector(facing, wall(origin, facing, 6))
        fx.tone(554, 0.18, 0.049)
        if (!guide.guiding) guide.guide(true)
      }
    }
    if (task.hint && age - dt < 10 && age >= 10 && !subtitle) say(task.hint, task.narrator)
    me.pulse = tending ? 0.92 : Math.sin((pi * pulse) / 0.674) ** 4
  }
  function paint({ dt, cam, narrow, motion, wave, run, rig, amount, hide, scenic }) {
    const quiet = reduced.matches
    if (dt && !puzzle && !document.hidden) fx.score(duet ? 9 : chapter, step)
    const { yaw } = me
    const fire = tending ? 0.61 + 0.069 * Math.sin(tick * 8) : pulse / 0.674
    const opening = step === 4 ? (quiet ? 1 : smoothstep(ripple, 0, 1.19)) : 0
    p.copy(me.p)
    p.x += 0.399 * Math.cos(yaw) - 0.47 * Math.sin(yaw)
    p.y += 1 - me.low * 0.39
    p.z -= 0.4 * Math.sin(yaw) + 0.47 * Math.cos(yaw)
    light.light(p.x, p.y, p.z, quiet ? 0 : me.pulse)
    if (!quiet && ripple < 2.84) {
      const speed = step === 4 ? 24.5 : 16.1
      const lead = ripple * speed
      const progress = glow[step - 1] + (glow[step] - glow[step - 1]) * smoothstep(ripple, 1.48, 2.82)
      light.spread(from, lead, progress, glow[step], 1.39 * (1 - smoothstep(ripple, 1.1, 2.82)))
    } else light.spread(p, pulse ? (1 - fire) * 12 : -4, glow[step], 0, quiet ? 0 : fire * 0.852)
    const guidePos = bird.root.position
    bird.root.visible =
      !cut && !puzzle && (step > 0 || chapter > 0) && guide.bird.distanceTo(cam.position) > 0.571
    if (bird.root.visible) {
      guidePos.copy(guide.bird)
      guidePos.y += Math.sin(tick * 3.76) * 0.131 + 0.169
      duet?.perch(guidePos, quiet)
      const turn = direction.subVectors(guidePos, me.p)
      const flying = me.speed > 0.42 || guide.guiding > 0
      const heading = flying ? Math.atan2(-turn.x, -turn.z) : Math.atan2(turn.x, turn.z)
      const diff = heading - bird.root.rotation.y
      bird.root.rotation.y +=
        Math.atan2(Math.sin(diff), Math.cos(diff)) * (quiet ? 1 : 1 - Math.exp(-dt * 5.41))
      bird.beat(tick, me.speed / 6, rig.turn, subtitle && spoken === 'Pip' ? 1 : 0)
      bird.root.scale.setScalar(step === 1 && ripple < 0.5 ? smoothstep(ripple, 0.02, 0.49) : 1)
    }
    scenery?.(tick, opening)
    if (duet) keeper.animate(step, tick, cut, ripple, guide, me, flock, quiet, dt, duet.echo)
    else keeper.wake(cut ? 0.871 + ripple : tick, opening)
    if (!duet && step === 4) {
      const v = direction.subVectors(keeper.root.position, me.p)
      const next = Math.atan2(v.x, v.z)
      const change = next - keeper.root.rotation.y
      if (cut) keeper.root.rotation.y = job.angle
      else
        keeper.root.rotation.y +=
          Math.atan2(Math.sin(change), Math.cos(change)) * (quiet ? 1 : 1 - Math.exp(-dt * 5.91))
    }
    if (puzzle) {
      flock.visible(false)
      wrist.hand.visible = false
      return
    }
    flock.visible(true)
    flock.draw({
      dt,
      t: tick,
      at: focus?.at ?? target?.at,
      guide: !scenic && !cut && (guide.guiding > 0 || (!focus && age > 8)),
      path: guide.trail,
      player: p,
      quiet,
      cast,
      pulse: fire,
      secret: secret?.at,
      trail: bird.root.visible ? guidePos : null,
      steady: step === 4 ? me.p : null,
      full: S.quality !== 1,
      melody: step === 2 || step === 3 ? duet?.melody : null,
    })
    const { hand, light: lamp } = wrist
    hand.visible = !hide
    if (hide) return
    hand.scale.setScalar(0.524 * Math.min(1, 0.54 + 0.652 * cam.aspect))
    const up = me.pulse * 0.076
    hand.position.set(
      Math.min(0.243 * narrow, 0.243 * cam.aspect) + wave * motion * 0.012 + rig.roll * 0.18 * amount,
      -0.048 + 0.012 * Math.cos(2 * me.walk) * motion - 0.086 * run + up,
      -0.64 + 0.026 * run - 1.07 * up,
    )
    hand.rotation.z = 0.023 + rig.roll * amount
    lamp.rotation.set(
      -0.35 * me.pulse + wave * motion * 0.131,
      0.14 + 0.22 * Math.cos(tick) * amount,
      -hand.rotation.z - 0.6 * rig.turn * amount,
      'ZXY',
    )
  }
  return {
    map,
    title,
    chapter,
    duet,
    open,
    guide: guidePlayer,
    update,
    paint,
    shot,
    get cut() {
      return !!puzzle || cut
    },
    present(renderer, aspect) {
      if (!puzzle?.render) return false
      puzzle.render(renderer, aspect)
      return true
    },
    inspect(dt) {
      if (!puzzle || document.hidden) return false
      elapsed += dt
      if (!puzzle.render && elapsed < 0.03) return false
      puzzle.update(elapsed)
      elapsed = 0
      return true
    },
    releaseLook: () => guide.release(),
    get clock() {
      return step === 4 && !reduced.matches ? age * smoothstep(age, 0, 1) : 0
    },
    hud(cam, ctx, mobile, pad) {
      if (puzzle) return
      hud.draw({
        cut,
        cam,
        ctx,
        mobile,
        pad,
        focus,
        target,
        task,
        step,
        tick,
        dialog,
        subtitle,
        spoken,
        active,
        guide,
        secret,
        fire: pulse / 0.674,
        cool: time < until || (duet && step === 2 && duet.listening && focus),
        waiting: duet?.waitingFor(step),
      })
    },
    close() {
      inspection = null
      puzzle?.close?.()
      duet?.link?.close()
      hud?.close()
      if (root) hide(root)
      if (wrist) hide(wrist.hand)
    },
  }
}
