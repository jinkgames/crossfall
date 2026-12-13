import * as T from 'three'
import { vec } from './world.js'
const $ = (id) => document.getElementById(id)
const set = (el, s) => {
  if (el.textContent !== s) el.textContent = s
}
const { clamp } = T.MathUtils
const tau = 2 * Math.PI
export function postHUD(title, chapter, job) {
  const root = $('letterHUD')
  root.hidden = false
  root.innerHTML = `<div id="postmark"><span>Delivery complete</span><small></small></div>
 <div id="assignment">
 <div><small></small><b aria-live="polite"></b></div>
 <span aria-hidden="true"><i></i><i></i><i></i><i></i></span></div>
 <div id="letterPrompt"><b></b><small></small></div>
 <div id="speech" role="status" aria-live="polite"><small></small><span></span></div>`
  const post = $('postmark')
  const heads = $('hud')
  const header = $('assignment')
  set(post.lastElementChild, title)
  set(header.querySelector('small'), (job.place ? 'Sky Mail' : '0' + (chapter + 1)) + '   /   ' + title)
  const goal = header.querySelector('b')
  const bars = header.querySelectorAll('i')
  const prompt = $('letterPrompt')
  const line = $('speech')
  const loc = vec(),
    ndc = vec()
  function marker(cam, ctx, point, scale, t, kind, ready, caption, color) {
    const W = ctx.canvas.width,
      H = ctx.canvas.height
    loc.copy(point)
    loc.y += kind === 'keeper' ? 0.894 : kind === 'moth' ? 0.54 : 0.648
    ndc.copy(loc).project(cam)
    const show = ndc.z <= 1 && ndc.z > -1 && Math.abs(ndc.x) < 0.9 && Math.abs(ndc.y) < 0.9
    let x = W * (ndc.x + 1) * 0.5,
      y = H * (1 - ndc.y) * 0.5
    ctx.save()
    if (!show) {
      if (kind === 'secret') {
        ctx.restore()
        return
      }
      loc.applyMatrix4(cam.matrixWorldInverse)
      const a = loc.z > 0 ? Math.atan2(-loc.y * 0.26, loc.x >= 0 ? 1 : -1) : Math.atan2(-loc.y, loc.x)
      const dx = Math.cos(a),
        dy = Math.sin(a)
      const r = Math.min(
        (W * 0.45 - 12) / Math.max(0.002, Math.abs(dx)),
        (H * 0.32 - 8) / Math.max(0.002, Math.abs(dy)),
      )
      ctx.translate(W * 0.5 + r * dx, H * 0.5 + r * dy)
      ctx.rotate(a)
      ctx.scale(scale, scale)
      ctx.fillStyle = '#0b1524cc'
      ctx.strokeStyle = color
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(14, 0)
      ctx.lineTo(-9, -9)
      ctx.lineTo(-5, 0)
      ctx.lineTo(-9, 9)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.restore()
      return
    }
    ctx.translate(Math.round(x), Math.round(y) + Math.sin(3.14 * t) * 2)
    ctx.scale(scale, scale)
    ctx.fillStyle = '#102035eb'
    ctx.strokeStyle = color
    ctx.lineWidth = 1.6
    ctx.save()
    ctx.rotate(Math.PI / 4)
    const d = ready ? 10.7 : 9.52
    ctx.fillRect(-d, -d, 2 * d, 2 * d)
    ctx.strokeRect(-d, -d, 2 * d, 2 * d)
    ctx.restore()
    ctx.fillStyle = color
    ctx.beginPath()
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4,
        r = i % 2 ? 2.87 : i % 4 ? 5.47 : 9.1
      ctx.lineTo(Math.sin(a) * r, -Math.cos(a) * r)
    }
    ctx.fill()
    if (caption) {
      ctx.textAlign = 'center'
      ctx.font = '500 12px Plex,monospace'
      ctx.fillStyle = '#0b172ce3'
      const hw = Math.ceil(ctx.measureText(caption).width / 2 + 5)
      ctx.fillRect(-hw, -36, hw * 2, 17)
      ctx.fillStyle = color
      ctx.fillText(caption, 0, -23)
    }
    ctx.restore()
  }
  return {
    draw({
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
      fire,
      cool,
      waiting,
    }) {
      const w = ctx.canvas.width,
        h = ctx.canvas.height
      ctx.clearRect(0, 0, w, h)
      heads.classList.toggle('inLetter', cut)
      if (cut) set(post.firstElementChild, step === 4 ? 'Delivery complete' : 'Special delivery')
      const compact = w < 620 || h < 435
      const scale = clamp(Math.min(w / 470, h / 506), 0.782, 1.258)
      const highlighted = focus || target
      const distance = Math.ceil(highlighted.d)
      const many = task.points?.length > 1
      const count = many ? '  ' + (task.points.length - active) + ' / ' + task.points.length : ''
      set(goal, waiting || task.goal + count)
      bars.forEach((s, i) => s.classList.toggle('earned', i < step))
      if (!cut && secret && secret !== highlighted && secret.d < 8 && secret.good)
        marker(cam, ctx, secret.at, scale, tick, 'secret', false, '', '#a4f9f4')
      const color = highlighted.kind === 'secret' ? '#b9fffd' : '#ffdc81'
      const pos = guide.visible || focus ? highlighted.at : guide.turn
      if (!cut && !waiting && (highlighted !== secret || distance <= 8 || guide.guiding > 0))
        marker(
          cam,
          ctx,
          pos,
          scale,
          tick,
          highlighted.kind,
          !!focus,
          focus || (compact && distance < 4) ? '' : distance + ' m',
          color,
        )
      const approach = focus
        ? ''
        : distance < target.range && target.good
          ? 'Turn to face'
          : 'Follow Pip'
      prompt.hidden = !!(cool || waiting)
      if (!prompt.hidden) {
        const key = pad ? (focus ? 'RT' : 'LT') : focus ? (mobile ? '✦' : 'E') : mobile ? '◇' : 'Q'
        const hint = focus ? (focus.kind === 'secret' ? 'Hidden letter' : task.action) : approach
        set(prompt.firstElementChild, key)
        set(prompt.lastElementChild, hint)
      }
      line.hidden = subtitle <= 0
      if (!line.hidden) {
        set(line.firstElementChild, spoken)
        set(line.lastElementChild, dialog)
      }
      if (cut) return
      const x = w * 0.5,
        y = h * 0.5
      ctx.beginPath()
      ctx.arc(x, y, 2.1, 0, tau)
      ctx.fillStyle = focus ? color : '#fff2cd'
      ctx.strokeStyle = '#07101cba'
      ctx.lineWidth = 2
      ctx.stroke()
      ctx.fill()
      if (focus?.growth) {
        ctx.lineWidth = 4
        ctx.beginPath()
        ctx.arc(x, y, 16 * scale, 0, tau)
        ctx.strokeStyle = '#0b1524cc'
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(x, y, 16 * scale, -1.571, -1.571 + focus.growth * tau)
        ctx.strokeStyle = '#c2ffab'
        ctx.stroke()
      } else if (fire || focus) {
        ctx.beginPath()
        ctx.arc(x, y, 9 * scale, -1.571, -1.571 + (1 - fire) * tau)
        ctx.lineWidth = 2.25
        ctx.strokeStyle = color
        ctx.stroke()
      }
    },
    close() {
      heads.classList.remove('inLetter')
      root.hidden = true
      root.replaceChildren()
    },
  }
}
