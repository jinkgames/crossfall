import { MathUtils } from 'three'
import { vec } from './world.js'
import { skyWhale } from './sky-whale.js'
import * as fx from './audio.js'

const { smoothstep, lerp } = MathUtils
const pi = Math.PI
export const spring = [3.47, 1.1, -10.62]

// Two short, skippable scenes. Sample the camera and the swimmers on
// the same clock so a slower device still sees them meet nose to nose.
export function swimming(parent) {
  const calf = skyWhale(parent)
  const dam = skyWhale(parent, true)
  const first = vec(-0.65, 0.89, 8.6),
    last = vec(...spring)
  const aim = vec(),
    eye = vec(),
    path = vec()
  let previous = -1
  const baby = calf.root,
    mother = dam.root
  function lens(cam, angle) {
    const portrait = Math.max(1, 1 / cam.aspect)
    cam.fov = angle + 18 * Math.min(1, portrait - 1)
    cam.position.copy(aim).lerp(eye, 1 + 0.41 * (portrait - 1))
    cam.lookAt(aim)
    cam.updateProjectionMatrix()
  }
  function shot(cam, stage, t) {
    if (stage === 1) {
      const k = smoothstep(t, 0, 4.3)
      eye.set(-1.07 + 2.1 * k, 2.92 - 0.41 * k, 12.39 - k * 0.644)
      aim.copy(first)
      aim.y += 0.92 + 0.326 * smoothstep(t, 0, 1.4)
      return lens(cam, 42)
    }
    const lift = smoothstep(t, 1.81, 7.91)
    const wide = smoothstep(t, 4, 8.96)
    const away = smoothstep(t, 9.84, 16)
    aim.copy(last)
    aim.y += 1.39 + 10.37 * lift + 3.31 * away
    aim.x += 3.224 * wide - 6.32 * away
    eye.set(
      2.63 + 1.38 * lift + 1.84 * wide - 2.4 * away,
      3.14 + 8.65 * lift + 4.56 * away,
      -7.59 + wide * 8.42 + 2.5 * away,
    )
    lens(cam, 46 + wide * 6)
  }
  function scene(stage, t, flock) {
    const cue = (at, n, adult = false) => {
      if (previous < at && t >= at) fx.whaleCall(n, adult)
    }
    if (stage === 1) {
      cue(0.467, 0)
      cue(2.274, 2)
      const rise = smoothstep(t, 0, 1.21)
      baby.position.copy(first)
      baby.position.y += 0.22 + rise * 1.13 + 0.18 * Math.sin(3.7 * t)
      baby.scale.setScalar(0.686 * smoothstep(t, 0, 0.95))
      baby.rotation.set(0, pi + 0.41 * Math.cos(1.69 * t), 0.214 * Math.cos(t * 1.7))
      if (previous < 0.5 && t >= 0.5) flock.spray(baby.position, 83, 2.7)
      calf.swim(t, Math.max(0, Math.sin(t * 3.4)))
    } else {
      cue(0.231, 4)
      cue(2.3, 1, true)
      cue(5.18, 2)
      cue(7.667, 3, true)
      cue(9.24, 0)
      cue(11.17, 5, true)
      const lift = smoothstep(t, 1.81, 7.91)
      const arrival = smoothstep(t, 3.4, 9)
      const home = smoothstep(t, 9.84, 16)
      const nose = Math.sin(pi * smoothstep(t, 8, 10.78))
      baby.scale.setScalar(0.725 + lift * 0.187)
      baby.position.copy(last)
      baby.position.x += lift * 0.53 + 0.356 * nose - home * 6.739
      baby.position.y += 1.4 + 10.26 * lift + 0.134 * Math.sin(t * 2.54) + home * 5.768
      baby.position.z += lift * 0.43 + home * 1.923
      baby.rotation.set(
        0.689 * Math.sin(lift * pi) + home * 0.174,
        pi + (pi / 2) * lift - smoothstep(t, 9.9, 14.02) * pi - home * 0.53,
        0.145 * Math.sin(t * 1.76),
      )
      calf.swim(t, Math.max(0, Math.cos(t * 2.13)))
      mother.visible = t > 2.81
      mother.scale.setScalar(3.32)
      mother.position.copy(last)
      mother.position.x += lerp(27.25, 4.617, arrival) - 0.312 * nose - 11.37 * home
      mother.position.y += lerp(18.59, 11.164, arrival) + home * 3.55 + 0.171 * Math.cos(t * 1.83)
      mother.position.z += lerp(-13.58, 0.223, arrival) - home * 3.18
      mother.rotation.set(
        0.081 + home * 0.127,
        pi * 0.5 + 0.61 * (1 - arrival) - 0.528 * home,
        -0.081 * Math.cos(t * 1.84),
      )
      dam.swim(t, Math.max(0, 0.431 * Math.sin(t * 1.21)))
      if (previous < 8.94 && t >= 8.94) flock.spray(aim, 118, 4.18)
      if (previous < 11.57 && t >= 11.57) flock.spray(baby.position, 61, 2.14)
    }
    previous = t
  }
  function animate(stage, t, cut, ripple, guide, me, flock, quiet, dt, call) {
    mother.visible = false
    baby.visible = stage > 0
    if (!baby.visible) return
    if (cut) return scene(stage, ripple, flock)
    const returnFromShot = previous >= 0
    previous = -1
    baby.rotation.set(0, pi, 0)
    if (stage === 1) {
      path.copy(guide.bird)
      path.y += 0.822 + 0.097 * Math.sin(t * 3.62)
      path.x -= 0.564 * Math.cos(me.yaw)
      path.z += 0.564 * Math.sin(me.yaw)
      baby.scale.setScalar(0.319)
      baby.position.lerp(path, returnFromShot || quiet ? 1 : 1 - Math.exp(-dt * 6.23))
    } else {
      baby.position.copy(last)
      baby.position.y += 1.38 + 0.152 * Math.cos(t * 2.313)
      baby.scale.setScalar(0.725)
    }
    baby.rotation.y = Math.atan2(baby.position.x - me.p.x, baby.position.z - me.p.z)
    calf.swim(t, quiet ? 0 : call)
    if (stage === 4) {
      // Her mother keeps circling the rooftops after the letter opens.
      mother.visible = true
      const phase = t * 0.137
      mother.position.set(
        last.x + 15 * Math.sin(phase),
        14 + 1.363 * Math.cos(3 * phase),
        last.z - 10 + 9 * Math.cos(phase),
      )
      mother.rotation.set(
        -0.181 * Math.sin(3 * phase),
        Math.atan2(-15 * Math.cos(phase), 9 * Math.sin(phase)),
        0.162,
      )
      mother.scale.setScalar(3.32)
      dam.swim(t)
    }
  }
  return { root: baby, animate, shot }
}
