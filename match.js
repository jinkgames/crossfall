import * as T from 'three'
import { vec } from './world.js'
import { clamp, lerp, sin, cos, PI, round2 } from './math.js'
import * as race from './race.js'
import { weapons } from './armory.js'
import { movement } from './movement.js'
import { actorAnimation } from './animation.js'

export function createMatch({
  S,
  fx,
  $,
  scene,
  weaponScene,
  lamp,
  controller,
  paused,
  prepareDuel,
  prepareParty,
  releaseMesh,
  prepareDuet,
  save,
  movePeer,
  waitingForParty,
  updateDuel,
  partyTick,
  end,
  getLevel,
  isMobile,
  rnd = Math.random,
}) {
  const sim = {
    mapID: -1,
    blocks: [],
    stages: race.classic,
    couch: null,
    active: null,
    circuitRun: null,
    ghost: null,
    couchRules: null,
    people: [],
    me: undefined,
    focus: undefined,
    streaks: [],
    feed: [],
    side: [0, 0],
    round: undefined,
    time: undefined,
    phase: 'menu',
    modal: '',
    money: undefined,
    owned: undefined,
    slot: undefined,
    primary: undefined,
    ammo: undefined,
    stock: undefined,
    perk: undefined,
    shopTime: undefined,
    bonus: undefined,
    winTimer: undefined,
    info: undefined,
    hintT: undefined,
    recoil: undefined,
    reload: undefined,
    disp: undefined,
    sprint: undefined,
    aim: undefined,
    hit: undefined,
    shieldHit: undefined,
    injury: undefined,
    delay: undefined,
    jumpT: undefined,
    watch: undefined,
    roaming: false,
    story: null,
    gunGame: false,
    raceStarts: undefined,
    scenic: false,
    headshot: undefined,
    over: undefined,
    notice: undefined,
    noticeT: undefined,
    keys: {},
    fire: false,
    ads: false,
    joyX: 0,
    joyY: 0,
    spy: false,
    mouseKick: 0,
    queued: false,
    lensWater: 0,
    room: null,
    countdown: 0,
    dealt: 0,
    shots: 0,
    critical: false,
    duelRoundEnd: -2,
    party: null,
  }
  const {
    overlap,
    walkable,
    postPath,
    navigation,
    route,
    tread,
    land,
    gravity,
    move,
    eye,
    wall,
    canSee,
    spring,
    shoulderSpace,
  } = movement(sim, footSound)

  // Split-screen players share a match. Swap only the fields owned by each seat.
  const seatFields = [
    'me', 'focus', 'slot', 'primary', 'owned', 'ammo',
    'stock', 'perk', 'money', 'recoil', 'reload', 'disp',
    'sprint', 'aim', 'hit', 'shieldHit', 'injury', 'delay',
    'jumpT', 'watch', 'bonus', 'hintT', 'notice', 'noticeT',
    'headshot', 'keys', 'fire', 'ads', 'joyX', 'joyY',
    'spy', 'mouseKick', 'queued', 'lensWater',
  ]
  const local = (a) => (sim.couch ? sim.couch.some((seat) => seat.actor === a) : a === sim.me)
  const human = (a) => (sim.party ? !a.bot : local(a))
  function enter(seat) {
    if (seat === sim.active) return
    const previous = sim.active.state
    for (const key of seatFields) {
      previous[key] = sim[key]
      sim[key] = seat.state[key]
    }
    previous.light = lamp.intensity
    lamp.intensity = seat.state.light
    sim.active = seat
  }
  function eachPlayer(fn) {
    if (!sim.couch) return fn()
    const back = sim.active
    for (const seat of sim.couch) {
      enter(seat)
      fn(seat)
    }
    enter(back)
  }
  // Run code written for the local player as whichever player on this screen it concerns.
  function own(a, fn) {
    if (!sim.couch) return a === sim.me && fn()
    const seat = sim.couch.find((seat) => seat.actor === a),
      back = sim.active
    if (!seat) return
    enter(seat)
    fn(seat)
    enter(back)
  }
  const sticks = () => (sim.couch ? sim.active.pad : controller)
  const stageFor = (a) => sim.stages[Math.min(a.k, sim.stages.length - 1)]
  const utilities = [
    { name: 'Pulse', desc: 'Mark visible rivals for 6s', cost: 450, glyph: 'scope' },
    { name: 'Surge', desc: 'Full stamina for 7s', cost: 350, glyph: 'jump' },
    { name: 'Patch', desc: 'Restore up to 35 HP', cost: 600, glyph: 'plus' },
    { name: 'Refill', desc: 'Instantly fill the held item', cost: 400, glyph: 'reload' },
    { name: 'Slipstream', desc: 'Sprint 15% faster for 5s', cost: 500, glyph: 'jump' },
  ]
  const lenses = [
    { name: 'Standard', cost: 0, desc: 'Dot · native zoom', glyph: 'dot' },
    { name: 'Halo', cost: 200, desc: 'Open ring · 1.4×', zoom: 1.4, glyph: 'halo' },
    { name: 'Prism', cost: 350, desc: 'Chevron · 2×', zoom: 2, glyph: 'chevron' },
    { name: 'Meridian', cost: 500, desc: 'Full scope · 3×', zoom: 3, glyph: 'cross' },
    { name: 'Horizon', cost: 700, desc: 'Full scope · 4.5×', zoom: 4.5, glyph: 'scope' },
    { name: 'Arc', cost: 300, desc: 'Split ring · 1.8×', zoom: 1.8, glyph: 'target' },
    { name: 'Beacon', cost: 400, desc: 'Ammo dial · 2.2×', zoom: 2.2, glyph: 'halo' },
  ]
  const mods = [
    { name: 'Focus', cost: 400, desc: '31% less spread', glyph: 'scope' },
    { name: 'Quick swap', cost: 550, desc: '33% less reload time', glyph: 'reload' },
    { name: 'Reservist', cost: 300, desc: 'Two extra refills', glyph: 'layers' },
    { name: 'Stride', cost: 450, desc: '25% less sprint drain', glyph: 'jump' },
    { name: 'Spring', cost: 350, desc: 'Half jump cost', glyph: 'jump' },
    { name: 'Recovery', cost: 500, desc: 'Stamina returns 40% faster', glyph: 'plus' },
    { name: 'Glide', cost: 450, desc: 'Crouch moves 25% faster', glyph: 'duck' },
    { name: 'Snap', cost: 400, desc: '50% quicker zoom transition', glyph: 'camera' },
    { name: 'Switch', cost: 300, desc: 'Half switch time', glyph: 'swap' },
    { name: 'Shell', cost: 850, desc: '15% less damage taken', glyph: 'shield' },
    { name: 'Rally', cost: 900, desc: '+12 HP on elimination', glyph: 'plus' },
    { name: 'Balance', cost: 650, desc: '25% less view kick', glyph: 'target' },
  ]
  const aisleNames = ['Primary', 'Sidearm', 'Utility', 'Optics', 'Upgrades']
  function kit() {
    return {
      side: 1,
      utility: -1,
      lens: 0,
      lensOwned: [true],
      utilities: [],
      active: 0,
      used: false,
      burst: 0,
      charge: 0,
    }
  }
  function magnification() {
    return lenses[sim.me.kit.lens].zoom || weapons[sim.slot].zoom || (sim.slot === 3 ? 3 : 1.7)
  }
  function supply(i) {
    return weapons[i].cap * (sim.perk[2] ? 5 : 3)
  }
  function activate() {
    if (sim.story) return
    const k = sim.me.kit
    if (!sim.me.hp || sim.room || sim.party || sim.gunGame || sim.phase !== 'active') return
    if (k.utility < 0) return say('CHOOSE A UTILITY IN SUPPLY')
    if (k.used && !sim.roaming) return say('READY NEXT ROUND')
    if (k.utility === 2 && sim.me.hp >= maxHP()) return say('FULL HEALTH')
    if (k.utility === 3) {
      if (!sim.slot) return say('SWITCH ITEMS TO REFILL')
      if (sim.ammo[sim.slot] === weapons[sim.slot].cap) return say('ALREADY FULL')
      sim.reload = k.charge = k.burst = 0
      sim.ammo[sim.slot] = weapons[sim.slot].cap
    }
    k.used = true
    k.active = [6, 7, 0, 0, 5][k.utility]
    if (k.utility === 1) {
      sim.me.energy = 100
      sim.me.tired = false
    }
    if (k.utility === 2) sim.me.hp = Math.min(maxHP(), sim.me.hp + 35)
    say(utilities[k.utility].name.toUpperCase() + ' ACTIVE')
    fx.utility(k.utility)
  }
  function requestAim(down, toggle = S.toggleAim) {
    if (sim.story) {
      if (down && !paused()) sim.story.guide()
      return
    }
    if (!sim.me?.hp || !sim.slot || sim.phase !== 'active' || sim.modal) return
    if (!down && toggle) return
    const next = toggle ? !sim.ads : down
    if (sim.ads !== next) fx.zoom(next)
    sim.ads = next
    $('scope').classList.toggle('active', sim.ads)
  }

  // A circuit run temporarily replaces the solo rules, never the profile.

  const soloRules = () => sim.circuitRun?.stop ?? sim.couchRules ?? S
  function maxHP() {
    return sim.room?.hp || sim.party?.rules.health || soloRules().health || 100
  }
  function atBase() {
    return sim.room && !sim.room.host ? sim.me.p.z < -18 : sim.me.p.z > 18
  }
  function doReload() {
    if (sim.story) return
    let w = weapons[sim.slot]
    if (sim.reload > 0 || !sim.slot || !sim.stock[sim.slot] || sim.ammo[sim.slot] >= w.cap || !sim.me.hp)
      return
    sim.me.kit.charge = sim.me.kit.burst = 0
    sim.reload = reloadDuration(w)
    sim.me.duration = sim.reload
    fx.click(1)
  }
  function reloadDuration(w) {
    return (w.duration || (w.side ? 1.22 : 1.67)) * (sim.perk[1] ? 0.67 : 1)
  }
  function lookBy(dx, dy, stick = false, rate) {
    if (sim.phase != 'active' || sim.modal || !sim.me.hp || sim.story?.cut) return
    sim.story?.releaseLook()
    const speed = rate ?? (stick ? sticks().speed : (isMobile() ? 0.0047 : 0.00215) * S.sens * 0.01)
    if (stick && S.padFlip) dy = -dy
    const k = speed * lerp(1, S.zoom * 0.01, sim.aim) * (sim.spy ? 0.32 : 1)
    sim.me.lookLift = clamp(sim.me.lookLift + dy * 0.00014, -0.029, 0.029)
    sim.me.yaw -= dx * k
    sim.me.pitch = clamp(sim.me.pitch - dy * k, -1.37, 1.37)
    sim.mouseKick = clamp(sim.mouseKick + dx * 0.00018, -0.046, 0.046)
  }
  // One bounded draw for surface marks. Keep the material and buffers alive
  // across rounds so the material can compile during loading.
  const decals = new T.InstancedMesh(
    new T.CircleGeometry(0.039, 9),
    new T.MeshBasicMaterial({ color: 0x211e1b, transparent: true, opacity: 0.84, depthWrite: false }),
    84,
  )
  const mark = new T.Object3D()
  let nextMark = 0
  decals.frustumCulled = false
  decals.count = 0
  scene.add(decals)
  function nextRound() {
    sim.phase = 'active'
    sim.round++
    if (!sim.gunGame || sim.round === 1) sim.time = sim.gunGame ? 0 : 90
    sim.shopTime = sim.gunGame ? 0 : 10
    sim.over = false
    nextMark = decals.count = 0
    sim.streaks = []
    sim.feed = []
    sim.info = ''
    eachPlayer(() => {
      sim.focus = sim.me
      sim.watch = 0
      sim.bonus = ''
      sim.hintT = sim.noticeT = 0
      resetLoadout()
    })
    sim.people.forEach(spawn)
    if (sim.ghost) spawn(sim.ghost, 1)
    if (sim.room) prepareDuel()
    if (sim.party) prepareParty()
    if (sim.story) {
      $('fire').setAttribute('aria-label', 'Shine lantern')
      $('scope').setAttribute('aria-label', 'Call your guide')
      sim.story.open({ scene, weaponScene, level: getLevel(), me: sim.me, releaseMesh })
      if (sim.people[1]) prepareDuet(sim.story.duet.link, sim.people[1])
    } else if (!sim.gunGame || sim.round === 1) fx.round()
  }
  function resetLoadout() {
    sim.shieldHit =
      sim.hit =
      sim.injury =
      sim.reload =
      sim.delay =
      sim.recoil =
      sim.disp =
      sim.aim =
      sim.sprint =
      sim.jumpT =
      sim.mouseKick =
        0
    sim.me.kit ??= kit()
    // Turning a phone while waiting to respawn must not swing the new view.
    if (sim.active?.phone) sim.active.phone.fresh = true
    Object.assign(sim.me.kit, { active: 0, used: false, burst: 0, charge: 0, previous: sim.me.kit.side })
    sim.slot = sim.gunGame ? stageFor(sim.me) : sim.primary
    sim.ammo = weapons.map((w) => w.cap)
    sim.stock = sim.ammo.map((c, i) => supply(i))
    sim.ads = sim.fire = sim.spy = sim.queued = false
    $('scope').classList.remove('active')
    ;(sim.couch ? sim.active.hud.glass : $('glass')).hidden = true
  }
  function spawn(a, i) {
    const flip = sim.round % 2 ? 1 : -1
    let j = a.laneIndex ?? i % soloRules().size,
      s = a.team ? -1 : 1
    Object.assign(a, {
      hp: maxHP(),
      shield: 0,
      returnIn: 0,
      low: 0,
      vy: 0,
      vx: 0,
      vz: 0,
      yaw: a.team ? PI : 0,
      pitch: 0,
      ground: 0.1,
      surface: sim.mapID === 2 ? 'grass' : sim.mapID === 3 ? 'wet' : 'stone',
      walk: -0.18 * PI,
      stride: 1.17,
      draw: 0.21,
      anim: null,
      rise: 0,
      riseRate: 0,
      impact: null,
      lookLift: 0,
      speed: 0,
      energy: 100,
      tired: false,
      wait: 0.37 + rnd() * 0.54,
      target: null,
      think: 0,
      nav: 0,
      burst: 0,
      dying: 0,
      alert: 0,
      pulse: 0,
      strafe: rnd() > 0.5 ? 1 : -1,
      roam: 0,
      opening: true,
      route: [],
      lane: [1, -14, 13, -1, 8, -9][j] * s * flip,
    })
    if (sim.gunGame && !sim.room && (!sim.party || sim.party.host)) {
      race.place(a, sim.people, sim.raceStarts, canSee, rnd)
      // A sightline over a crate need not be a clear path. Prefer an open
      // first few steps, with a view back towards the centre of the map.
      if (human(a)) {
        const start = eye(a),
          knee = vec(a.p.x, 0.65, a.p.z),
          center = a.yaw
        let best = -Infinity
        for (let i = 0; i < 16; i++) {
          const turn = (i * PI) / 8,
            yaw = center + turn,
            direction = vec(-sin(yaw), 0, -cos(yaw))
          const view = wall(start, direction, 16)
          const run = wall(knee, direction, 8, 0.31)
          const score = 2 * run + view * 0.4 + 3 * cos(turn)
          if (score > best) {
            a.yaw = yaw
            best = score
          }
        }
      }
      a.opening = false
      a.shield = 1.25
    } else if (sim.roaming && sim.mapID === 10) {
      a.p.set(0, 0, 10.67)
      a.pitch = 0.116
    } else a.p.set([0, -10, 12, -3, 4, -6][j] * s, 0, (j == 0 ? 24.5 : 24.04 + rnd() * 0.52) * s)
    if (sim.party) {
      a.goal = a.p.clone()
      a.materialUnderfoot = a.surface
      a.arriving = !sim.party.host
      a.lastFrom = -1
      a.lastHead = false
      a.remoteItem = sim.gunGame ? stageFor(a) : 2
    }
    a.root.visible = a.blob.visible = a != sim.me
  }
  function racePoint(a, b) {
    if (sim.room) {
      sim.duelRoundEnd = a === sim.me ? 0 : 1
      sim.phase = 'round'
      sim.winTimer = 1.15
    } else if (!sim.party || sim.party.host) b.returnIn = 1.85
    if (a.k === sim.stages.length) {
      eachPlayer(() => (sim.hintT = sim.noticeT = 0))
      sim.phase = 'round'
      sim.over = true
      sim.winTimer = 2.5
      sim.info =
        (a === sim.me && !sim.couch ? 'VICTORY' : a.name + ' WINS') +
        '<small>GUN GAME · ' +
        sim.stages.length +
        ' STAGES</small>'
      if (a === sim.people[0]) S.wins++
      fx.round(local(a) ? 0 : 1, true)
      own(sim.people[0], () => save(true))
      return
    }
    if (sim.room) {
      const next = stageFor(a)
      sim.hintT = sim.noticeT = 0
      sim.info =
        (a === sim.me ? 'STAGE ' + (a.k + 1) : a.name + ' ADVANCES') +
        '<small>' +
        weapons[next].name.toUpperCase() +
        ' · ' +
        sim.me.k +
        ' – ' +
        sim.people[1].k +
        '</small>'
      if (a === sim.me) fx.promote(sim.me.k, sim.stages.length)
      else fx.tone(247, 0.26)
      return
    }
    if (stageFor(a) === 0) a.pulse = 0
    own(a, () => {
      sim.slot = stageFor(sim.me)
      sim.me.kit.charge = sim.me.kit.burst = 0
      sim.ads = sim.spy = false
      sim.reload = sim.aim = 0
      sim.me.draw = sim.delay = 0.25
      $('scope').classList.remove('active')
      sim.bonus =
        'STAGE ' +
        (sim.me.k + 1) +
        ' · ' +
        weapons[sim.slot].name.toUpperCase() +
        '<small>' +
        (!sim.slot
          ? 'FINAL · ONE TAG'
          : sim.me.k === sim.stages.length - 1
            ? 'FINAL STAGE'
            : (sim.headshot ? 'HEADSHOT · ' : '+1 · ') + (b?.name || 'STAGE CLEAR')) +
        '</small>'
      fx.promote(sim.me.k, sim.stages.length)
    })
    if (!local(a)) {
      a.target = null
      a.think = 0
      a.wait = 0.35
      a.nav = 0
      a.burst = 0
      if (a.k === sim.stages.length - 1) {
        eachPlayer(() => say(a.name.toUpperCase() + ' · FINAL STAGE'))
        fx.tone(247, 0.2, 0.086)
        fx.tone(196, 0.25, 0.086, 0.13)
      }
    }
  }
  function raceUpdate(dt) {
    for (const [i, a] of sim.people.entries()) {
      if (a.hp || (a.returnIn -= dt) > 0) continue
      spawn(a, i)
      own(a, () => {
        resetLoadout()
        sim.hintT = sim.noticeT = 0
        fx.tone(494, 0.17, 0.1)
      })
    }
  }
  // A friend's run on the same course. It can't be hit, block the way or be heard.
  function haunt(dt) {
    const at = sim.ghost.run.at(-sim.time)
    sim.ghost.hp = at ? 100 : 0
    if (!at) return
    sim.ghost.goal.set(at.x, at.y, at.z)
    sim.ghost.yaw = at.yaw
    sim.ghost.speed = at.speed
    if (sim.ghost.p.distanceTo(sim.ghost.goal) > 3) {
      sim.ghost.p.copy(sim.ghost.goal)
      sim.ghost.anim = null
    }
    movePeer(sim.ghost, dt, true)
  }
  function elapsed() {
    const seconds = Math.floor(-sim.time)
    return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  }
  function placement() {
    let place = 1
    for (const a of sim.people) if (race.compare(a, sim.me) < 0) place++
    return place
  }
  function finish(j) {
    if (sim.gunGame) {
      if (j < 0 || sim.phase !== 'active') return
      const winner = sim.people[j],
        out = sim.people[1 - j]
      // A guest can receive the next point before the last health update.
      if (out.hp) damage(winner, out, out.hp)
      racePoint(winner, out)
      return
    }
    if (sim.room || sim.party) sim.duelRoundEnd = j
    sim.phase = 'round'
    sim.me.results ??= []
    sim.me.results.push({ team: j, seconds: Math.max(0, Math.round(90 - sim.time)) })
    sim.winTimer = 3.8
    if (j >= 0) sim.side[j]++
    let reward = (j == 0 ? 650 : 300) + (sim.me.hp ? 200 : 0)
    sim.money += reward
    sim.over = sim.side.includes(4)
    sim.info =
      (j < 0 ? 'DRAW' : j ? 'ROUND LOST' : 'ROUND WON') +
      '<small>+$' +
      reward +
      (sim.me.hp ? ' · SURVIVAL BONUS INCLUDED' : '') +
      '</small>'
    if (sim.room || sim.party || sim.couch)
      sim.info =
        (j < 0 ? 'DRAW' : j ? 'ROUND LOST' : 'ROUND WON') +
        '<small>' +
        sim.side[0] +
        ' – ' +
        sim.side[1] +
        '</small>'
    fx.round(j, sim.over)
    if (sim.over && sim.side[0] == 4) S.wins++
    save(sim.over)
  }
  function say(t) {
    sim.notice = t
    sim.noticeT = 1.3
  }
  const exitTime = 0.55
  function hitFeedback(a, b, head) {
    b.alert = 0.16
    own(b, (seat) => {
      seat?.phone?.buzz(70)
      sim.injury = 1
      fx.hurt()
      sim.me.from = a.p.clone()
    })
    own(a, () => {
      sim.shieldHit = 0
      sim.hit = 0.16
      sim.headshot = head
      fx.hit(!b.hp)
    })
  }
  function knockout(a, b, head) {
    b.dying = exitTime
    sim.feed.unshift({ a, b, head, t: 4.5 })
    sim.feed.length = Math.min(4, sim.feed.length)
    own(a, () => {
      let prize = head ? 650 : 500
      if (!sim.gunGame) sim.money += prize
      if (sim.perk[10] && sim.me.hp) sim.me.hp = Math.min(maxHP(), sim.me.hp + 12)
      sim.bonus =
        (head ? 'HEADSHOT' : 'ELIMINATION') +
        (sim.room || sim.party || sim.gunGame || sim.couch ? '' : '   +$' + prize) +
        '<small>' +
        b.name +
        '</small>'
      sim.hintT = 1.65
    })
    own(b, () => {
      if (sim.gunGame) sim.hintT = sim.noticeT = 0
      sim.me.killer = a.name
      sim.fire = sim.ads = sim.spy = false
      sim.reload = 0
      sim.watch = 0
    })
  }
  function damage(a, b, d, head = false) {
    if (!b.hp || sim.phase != 'active' || b.shield > 0) return
    if (b === sim.me && sim.perk[9]) d = Math.ceil(d * 0.85)
    b.hp = Math.max(0, b.hp - d)
    if (sim.party) {
      b.lastFrom = a.seat
      b.lastHead = head
    }
    hitFeedback(a, b, head)
    if (b.hp == 0) {
      a.k++
      b.d++
      knockout(a, b, head)
      if (a === sim.people[0]) {
        S.kills++
        save()
      }
      if (sim.gunGame && !sim.room) racePoint(a, b)
    }
  }
  function trace(p, v, d, c) {
    sim.streaks.push({ p: p.clone(), end: p.clone().addScaledVector(v, d), c, t: 0.105 })
  }
  function pointsFor(item, zone) {
    return sim.gunGame && !item ? maxHP() : Math.round(weapons[item].power * [0.71, 1, 1.8][zone])
  }
  function shoot() {
    if (sim.reload || sim.delay > 0 || sim.spy || !sim.me.hp) return
    let w = weapons[sim.slot]
    if (sim.slot && !sim.ammo[sim.slot]) {
      doReload()
      return
    }
    if (sim.slot) sim.ammo[sim.slot]--
    sim.me.shield = 0
    const k = sim.me.kit
    if (w.burst && !k.burst) k.burst = Math.min(w.burst, sim.ammo[sim.slot] + 1)
    sim.delay += k.burst && !--k.burst ? w.pause : w.rate
    sim.me.pulse = 1
    fx.shot(sim.slot)
    sim.active?.phone?.buzz(14)
    let spread =
      (0.004 + sim.disp * 0.019 + sim.me.speed * 0.0017) *
      (sim.me.low > 0.5 ? 0.69 : 1) *
      (1 - 0.82 * sim.aim) *
      (sim.perk[0] ? 0.69 : 1)
    let p = eye(sim.me),
      v = vec(0, 0, -1).applyEuler(new T.Euler(sim.me.pitch + sim.recoil, sim.me.yaw, 0, 'YXZ'))
    v.add(vec(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).multiplyScalar(spread)).normalize()
    let best = wall(p, v, sim.slot ? 88 : 2.25),
      target = null,
      where
    for (let b of sim.people)
      if (b.hp && b.team !== sim.me.team) {
        let q = b.p.clone().sub(p),
          t = q.dot(v)
        if (t < 0 || t > best + 0.06) continue
        let pos = p.clone().addScaledVector(v, t),
          y = pos.y - b.p.y,
          xz = Math.hypot(pos.x - b.p.x, pos.z - b.p.z)
        let r = (sim.slot ? 0.37 : 0.7) + (isMobile() && !sticks().active && S.assist ? 0.115 : 0)
        if (y < 0 || y > 1.88 - b.low * 0.54 || xz > r) continue
        best = t
        target = b
        where = y > 1.48 - b.low * 0.54 ? 2 : y < 0.82 - b.low * 0.26 ? 0 : 1
      }
    if (sim.room) sim.shots++
    if (sim.party) sim.me.actions++
    if (target) {
      // Show contact with the protection we can see. Only the normal
      // damage feedback (from the host in a party) can award a hit.
      if (target.shield > 0) {
        if (sim.shieldHit <= 0) fx.deflect()
        sim.shieldHit = 0.2
        sim.hit = 0
      }
      const points = pointsFor(sim.slot, where)
      if (sim.room) {
        sim.dealt += points
        sim.critical = where == 2
      }
      if (sim.party && !sim.party.host) {
        // Keep a short tail so a lost datagram cannot eat a score.
        sim.party.hits.push([sim.me.actions, target.seat, target.d, sim.slot, where, round2(sim.time)])
        if (sim.party.hits.length > 10) sim.party.hits.shift()
      } else if (!sim.room || sim.room.host) damage(sim.me, target, points, where == 2)
    }
    if (w.cap && !target && best < 87) {
      mark.position.copy(p).addScaledVector(v, best - 0.012)
      mark.lookAt(p)
      mark.updateMatrix()
      decals.setMatrixAt(nextMark, mark.matrix)
      decals.instanceMatrix.needsUpdate = true
      const capacity = decals.instanceMatrix.count
      nextMark = (nextMark + 1) % capacity
      decals.count = Math.min(decals.count + 1, capacity)
    }
    if (w.cap) trace(p, v, best, target ? '#ff8245' : '#ffe2ab')
    if (sim.gunGame && weapons[sim.slot] !== w) return
    sim.recoil += sim.slot
      ? (sim.perk[11] ? 0.75 : 1) *
        (0.018 + (sim.slot == 3 ? 0.033 : 0)) *
        (1 - 0.53 * sim.aim) *
        (1 - 0.28 * sim.me.low)
      : 0.025
    sim.disp = Math.min(1, sim.disp + 0.29)
  }
  // One half turn per footfall. Keep the fractional distance across simulation
  // ticks so animation, sound and view motion cannot drift apart.
  function footfall(a, distance, dt) {
    if (!distance || a.surface === 'air') return 0
    // Take shorter steps on stairs, easing through the approach and exit.
    const length = Math.abs(a.rise) > 0.028 || Math.abs(a.riseRate) > 0.6 ? 0.84 : 1.17
    const stride = (length + 0.18 * clamp(a.speed - 4.02, 0, 2.43)) * (1 - 0.34 * a.low)
    a.stride = lerp(a.stride, stride, 1 - Math.exp(-dt * 17))
    const before = Math.floor(a.walk / PI)
    a.walk += (distance * PI) / a.stride
    const beat = Math.floor(a.walk / PI)
    if (beat === before) return 0
    const foot = beat % 2 ? 1 : -1
    if (a.anim) a.anim.plant = foot
    return foot
  }
  function player(dt) {
    let a = sim.me
    if (!a.hp || !(dt > 0)) return
    const k = a.kit
    k.active = Math.max(0, k.active - dt)
    if (sim.story?.cut) {
      a.speed = a.vx = a.vz = sim.jumpT = 0
      move(a, dt, 0, 0)
      sim.story.update(dt, false, sim.queued)
      sim.queued = false
      return
    }
    const pads = sticks(),
      pad = pads.active
    const duck = sim.keys.KeyC || pads.crouch
    let x = (sim.keys.KeyD ? 1 : 0) - (sim.keys.KeyA ? 1 : 0) + sim.joyX + (pad ? pads.move.x : 0),
      z = (sim.keys.KeyW ? 1 : 0) - (sim.keys.KeyS ? 1 : 0) + sim.joyY - (pad ? pads.move.y : 0),
      n = Math.hypot(x, z)
    if (n > 1) {
      x /= n
      z /= n
    }
    if (pad && (pads.look.x || pads.look.y)) lookBy(pads.look.x * dt, pads.look.y * dt * 0.7, true)
    const swing = pads.swing?.()
    if (swing) {
      lookBy(swing.x, swing.y, false, 1)
      if (swing.level) sim.me.pitch = 0
    }
    if (sim.keys.ArrowRight || sim.keys.ArrowLeft) lookBy((sim.keys.ArrowRight ? 1 : -1) * dt * 850, 0)
    if (sim.keys.ArrowDown || sim.keys.ArrowUp) lookBy(0, (sim.keys.ArrowDown ? 1 : -1) * dt * 620)
    let run =
      n > 0.1 &&
      (sim.keys.ShiftLeft || sim.keys.ShiftRight || sim.joyY > 0.87 || pads.sprint) &&
      !a.tired &&
      !sim.ads &&
      !sim.fire &&
      !sim.reload &&
      !sim.spy &&
      (!isMobile() || !duck)
    let fast = run
    a.low = lerp(a.low, duck && !run ? 1 : 0, 1 - Math.exp(-dt * 15.0))
    sim.aim = lerp(
      sim.aim,
      (sim.ads && sim.slot && !sim.reload) || sim.spy ? 1 : 0,
      1 - Math.exp(-dt * (sim.perk[7] ? 29.2 : 18.51)),
    )
    sim.sprint = lerp(sim.sprint, fast ? 1 : 0, 1 - Math.exp(-dt * 12.73))
    let speed =
      (fast ? 6.45 : 4.02) *
      (1 - a.low * (sim.perk[6] ? 0.35 : 0.48)) *
      (1 - 0.4 * sim.aim) *
      (sim.slot ? 1 : 1.08)
    if (fast && k.active && k.utility === 4 && a.ground > 0) speed *= 1.15
    let vx = (x * cos(a.yaw) - z * sin(a.yaw)) * speed,
      vz = (-z * cos(a.yaw) - x * sin(a.yaw)) * speed
    // Integrate the ease toward the desired velocity, matching the old
    // 60 Hz stopping distance at any cadence. Use the mean for movement
    // and keep the end velocity for the next tick.
    const response = (a.ground > 0 ? 29.52 : 6.36) * dt
    const blend = -Math.expm1(-response)
    const moveX = lerp(vx, a.vx, blend / response)
    const moveZ = lerp(vz, a.vz, blend / response)
    a.vx = lerp(a.vx, vx, blend)
    a.vz = lerp(a.vz, vz, blend)
    a.energy = clamp(
      a.energy + (fast ? (sim.perk[3] ? -12.75 : -17) : sim.perk[5] ? 26.6 : 19) * dt,
      0,
      100,
    )
    if (k.active && k.utility === 1) a.energy = 100
    if (a.energy <= 0) a.tired = true
    if (a.energy > 24) a.tired = false
    if (sim.jumpT > 0 && a.ground > 0) {
      a.vy = Math.sqrt(2 * gravity * (a.energy < 20 ? 0.494 : 1.318))
      a.energy = Math.max(0, a.energy - (sim.perk[4] ? 10 : 20))
      a.ground = -1
      sim.jumpT = 0
      fx.takeoff(tread(a))
    }
    sim.jumpT -= dt
    // Ladder climbing, with an automatic step onto the roof
    if (sim.roaming || sim.gunGame) sim.stock[sim.slot] = supply(sim.slot)
    let s = Math.sign(a.p.z),
      roof = a.p.x * s > 0 ? 7.5 : 5.7
    if (
      Math.abs(Math.abs(a.p.x) - 18) < 0.69 &&
      Math.abs(Math.abs(a.p.z) - 16.94) < 0.42 &&
      vz * s < -0.45 &&
      a.p.y < roof &&
      sim.blocks.some((b) => b.max.y === roof && overlap(b, a.p.x, 16.05 * s, 0))
    ) {
      a.vy = 4.5
      if (a.p.y + dt * 4.5 >= roof) {
        a.p.y = roof
        a.p.z = 16.05 * s
        a.vy = 0
      }
    }
    let oldX = a.p.x,
      oldZ = a.p.z
    move(a, dt, moveX, moveZ)
    a.speed = Math.min(7, Math.hypot(a.p.x - oldX, a.p.z - oldZ) / dt)
    const foot = footfall(a, a.speed * dt, dt)
    if (foot) fx.step((fast ? 0.99 : 0.72) * (1 - 0.56 * a.low) * (sim.story ? 0.59 : 1), 0, tread(a), foot)
    if (sim.story) {
      sim.story.update(dt, !sim.scenic && sim.fire, !sim.scenic && sim.queued)
      sim.queued = false
      return
    }
    if (isMobile() && !pad && S.assist && (sim.fire || sim.ads)) {
      let v = vec(0, 0, -1).applyEuler(new T.Euler(a.pitch, a.yaw, 0, 'YXZ')),
        max = 0.989,
        t
      for (let b of sim.people)
        if (b.team && b.hp && !b.shield) {
          let q = eye(b).sub(eye(a))
          q.y -= 0.36
          q.normalize()
          if (q.dot(v) > max && canSee(a, b)) {
            t = q
            max = q.dot(v)
          }
        }
      if (t) {
        let k = 1 - Math.exp(-dt * 6.07),
          angle = Math.atan2(-t.x, -t.z) - a.yaw
        a.yaw += Math.atan2(sin(angle), cos(angle)) * k
        a.pitch = lerp(a.pitch, Math.asin(t.y), k)
      }
    }
    if (sim.reload > 0) {
      const before = sim.reload
      sim.reload = Math.max(0, sim.reload - dt)
      if (before > sim.me.duration * 0.36 && sim.reload <= sim.me.duration * 0.36) fx.click(0)
      if (before > sim.me.duration * 0.12 && sim.reload <= sim.me.duration * 0.12) fx.click(2)
      if (!sim.reload) {
        let n = Math.min(weapons[sim.slot].cap - sim.ammo[sim.slot], sim.stock[sim.slot])
        sim.ammo[sim.slot] += n
        sim.stock[sim.slot] -= n
      }
    }
    if (sim.spy) k.charge = k.burst = 0
    if (k.charge > 0) {
      k.charge -= dt
      if (k.charge <= 0) {
        sim.delay = k.charge
        k.charge = 0
        shoot()
      }
    } else if (sim.fire || sim.queued || k.burst) {
      if (weapons[sim.slot].wind && !sim.reload && sim.delay <= 0 && !sim.spy && sim.ammo[sim.slot]) {
        k.charge = weapons[sim.slot].wind + sim.delay
        fx.charge()
      } else shoot()
    }
    sim.queued = false
  }
  function soundPan(offset, distance) {
    const yaw = sim.focus === sim.me ? sim.me.yaw : (sim.focus.anim?.yaw ?? sim.focus.yaw)
    return distance ? (offset.x * cos(yaw) - offset.z * sin(yaw)) / distance : 0
  }
  // The observed teammate gets the same left/right cadence as the player.
  // Other steps and landings share distance, panning and wall muffling.
  function footSound(a, foot, speed = 0) {
    const material = tread(a)
    if (a === sim.focus) {
      if (speed) fx.land(material, speed, sim.story ? 0.66 : 1)
      else fx.step(0.72, 0, material, foot)
      return
    }
    const offset = a.p.clone().sub(sim.focus.p)
    const distance = offset.length(),
      reach = sim.room || sim.party ? 16 : 12
    if (distance >= reach) return
    const level = (sim.room || sim.party ? 0.68 : 0.58) * (1 - distance / reach)
    const pan = soundPan(offset, distance),
      blocked = !canSee(sim.focus, a)
    if (speed) fx.land(material, speed, level, pan, blocked)
    else fx.step(level * (1 - 0.55 * a.low), pan, material, 0, blocked)
  }
  function bot(a, dt) {
    a.think -= dt
    a.wait = Math.max(0, a.wait) - dt
    a.nav -= dt
    a.roam -= dt
    // Scale both teams. A fixed-strength allied squad could clear Rookie
    // rounds by itself and would rarely survive the Elite opening.
    let p = a.p,
      dir = a.team ? 1 : -1,
      skill = sim.party?.rules.diff ?? (a.team ? soloRules().diff : 1 + (S.diff - 1) * 0.68),
      pace = 1 + (skill - 1) * 0.14,
      item = sim.gunGame ? stageFor(a) : 2,
      close = item === 0
    if (a.think <= 0 || (!a.target?.hp && a.target)) {
      a.think = (0.095 + rnd() * 0.1) / pace
      let old = a.target,
        best = close ? 5 : 55
      a.target = null
      for (let b of sim.people)
        if (b.team != a.team && b.hp && !b.shield) {
          let d = b.p.distanceTo(p)
          // Experienced bots stay with a visible opponent unless someone gets closer.
          if (b === old && skill > 1) d *= 1 - (skill - 1) * 0.14
          if (d < best && !(human(b) && Math.abs(b.p.z) > 18 && sim.time > 86) && canSee(a, b)) {
            best = d
            a.target = b
          }
        }
      if (a.target && old != a.target) {
        // Give players time to surprise a bot approaching from behind.
        const to = a.target.p
        const turn = Math.atan2(p.x - to.x, p.z - to.z) - a.yaw
        const surprise = Math.max(0, -cos(turn)) * (0.3 / pace)
        a.wait = Math.max(a.wait, 0.66 + rnd() * 0.45 - skill * 0.14 + surprise)
        if (!sim.gunGame) a.burst = 0
      }
    }
    let x = 0,
      z = 0,
      b = a.target
    if (b) {
      let v = b.p.clone().sub(p),
        d = v.length()
      v.normalize()
      a.yaw = Math.atan2(-v.x, -v.z)
      a.pitch = Math.atan2(b.p.y - p.y, d)
      if (a.roam < 0) {
        a.roam = (0.56 + rnd() * 1.1) / pace
        a.strafe *= -1
      }
      const push = close ? 5.7 : d > 18 ? 1.65 : d < 3 ? -1 : 0.14
      const step = close ? 0 : a.strafe * 1.42 * pace
      x = v.x * push + v.z * step
      z = v.z * push - v.x * step
      if (a.wait <= 0 && (!close || d <= 2.2) && canSee(a, b)) {
        const w = weapons[item]
        a.shield = 0
        a.pulse = 1
        if (sim.party) a.actions++
        a.burst++
        if (!sim.gunGame) a.wait += a.burst % 4 ? 0.123 : (0.69 + rnd() * 0.49) / pace
        else if (w.cap && a.burst === w.cap) {
          a.burst = 0
          a.wait += w.duration || (w.side ? 1.22 : 1.67)
        } else if (w.burst && a.burst % w.burst === 0) a.wait += w.pause
        else if (!w.burst && w.rate < 0.13 && a.burst % 5 === 0) a.wait += (0.57 + rnd() * 0.41) / pace
        else a.wait += w.rate + (w.wind || 0)
        let source = eye(a)
        source.y -= 0.22
        let target = eye(b)
        target.y -= 0.38
        let chance = (0.31 + skill * 0.099) * clamp(1.24 - d * 0.027, 0.35, 1) * (human(b) ? 0.78 : 1)
        let good = close || rnd() < chance
        if (!good) target.add(vec((rnd() - 0.5) * 3, (rnd() - 0.45) * 2.4, (rnd() - 0.5) * 3))
        let delta = target.sub(source),
          length = delta.length()
        delta.normalize()
        let dist = wall(source, delta, length + 2)
        if (!close) trace(source, delta, Math.min(length, dist), '#ffd78a')
        if (good && dist >= length - 0.02)
          damage(a, b, sim.gunGame ? (close ? maxHP() : w.power) : human(b) ? 14 + skill * 2 : 19)
        let offset = source.clone().sub(sim.focus.p),
          r = offset.length(),
          pan = soundPan(offset, r)
        fx.shot(item, (canSee(sim.focus, a) ? 0.51 : 0.29) / (1 + r * 0.12), pan)
      }
    } else {
      if (a.opening && (p.z * dir > -2 || sim.time < 80)) a.opening = false
      if (a.nav <= 0 || !a.route.length) {
        a.nav = (0.57 + rnd() * 0.53) / pace
        if (a.opening) a.route = route(p, a.lane, dir * 3)
        else {
          let other = sim.people
            .filter((t) => t.team != a.team && t.hp)
            .sort((q, w) => q.p.distanceToSquared(p) - w.p.distanceToSquared(p))[0]
          if (other) a.route = route(p, other.p.x, other.p.z, other.p.y)
        }
      }
      while (a.route.length && Math.hypot(a.route.at(-1).x - p.x, a.route.at(-1).z - p.z) < 0.22)
        a.route.pop()
      if (a.route.length) {
        let n = a.route.at(-1),
          d = Math.hypot(n.x - p.x, n.z - p.z),
          speed = close ? 5.65 : 3.22 + (a.lane + 14) * 0.032 + (skill - 1) * 0.14
        x = ((n.x - p.x) * speed) / d
        z = ((n.z - p.z) * speed) / d
        a.yaw = Math.atan2(-x, -z)
        a.pitch = 0
      }
    }
    if (sim.time > 89.25) {
      x = z = 0
    }
    for (let f of sim.people)
      if (f !== a && f.hp && Math.abs(f.p.y - p.y) < 1.5) {
        let dx = p.x - f.p.x,
          dz = p.z - f.p.z,
          d = Math.hypot(dx, dz)
        if (d < 0.88 && d > 0.01) {
          x += (dx * (0.88 - d) * 5) / d
          z += (dz * (0.88 - d) * 5) / d
        }
      }
    const lastX = p.x,
      lastZ = p.z
    move(a, dt, x, z)
    a.speed = Math.hypot(p.x - lastX, p.z - lastZ) / dt
    const foot = footfall(a, a.speed * dt, dt)
    if (foot) footSound(a, foot)
  }
  function hasEdge(a) {
    if (sim.couch && a !== sim.me && local(a))
      return sim.couch.find((seat) => seat.actor === a).state.slot === 0
    return a === sim.me
      ? sim.slot === 0
      : sim.room
        ? sim.room.peer?.slot === 0
        : sim.party && !a.bot
          ? a.remoteItem === 0
          : sim.gunGame && stageFor(a) === 0
  }
  // What fades after a shot, a hit or a notice.
  function recover(dt) {
    sim.hit -= dt
    sim.shieldHit -= dt
    sim.injury = Math.max(0, sim.injury - dt * 1.9)
    // Keep the remainder of the current tick across consecutive actions.
    sim.delay = Math.max(0, sim.delay) - dt
    sim.noticeT -= dt
    sim.hintT -= dt
    sim.recoil *= Math.exp(-dt * 12)
    sim.disp = Math.max(0, sim.disp - dt * 1.82)
    sim.mouseKick *= Math.exp(-dt * 9)
  }
  function update(dt) {
    if (!(dt > 0)) return
    if (sim.party && waitingForParty()) return
    for (let a of sim.people) {
      if (a.shield > 0 && (!sim.party || !sim.countdown)) a.shield = Math.max(0, a.shield - dt)
      a.draw = Math.max(0, a.draw - dt)
      a.lookLift *= Math.exp(-dt * 12)
      a.alert = Math.max(0, a.alert - dt)
      a.pulse = Math.max(0, a.pulse - dt * (hasEdge(a) ? 2.5 : 9))
      a.dying = Math.max(0, a.dying - dt)
    }
    eachPlayer(() => recover(dt))
    sim.streaks = sim.streaks.filter((s) => (s.t -= dt) > 0)
    sim.feed = sim.feed.filter((f) => (f.t -= dt) > 0)
    if (sim.room) {
      updateDuel(dt)
      return
    }
    if (sim.party && !partyTick(dt)) return
    if (sim.phase == 'round') {
      sim.winTimer -= dt
      if (sim.winTimer <= 0) {
        if (sim.over) end()
        else nextRound()
      }
      return
    }
    sim.time -= dt
    if (sim.circuitRun) {
      sim.circuitRun.path.add(-sim.time, sim.me)
      if (sim.ghost) haunt(dt)
    }
    if (sim.gunGame) raceUpdate(dt)
    else if (!sim.roaming) sim.shopTime -= dt
    eachPlayer(() => player(dt))
    if (sim.story) {
      const friend = sim.people[1],
        link = sim.story.duet?.link
      if (friend?.hp) {
        if (link?.peer) movePeer(friend, dt, link.direct)
        else friend.hp = 0
      }
      return
    }
    for (let a of sim.people) if (!human(a) && a.hp && sim.phase === 'active') bot(a, dt)
    if (sim.gunGame) return
    let blue = sim.people.filter((a) => a.hp && !a.team),
      red = sim.people.filter((a) => a.hp && a.team)
    if (!sim.roaming && (!blue.length || !red.length || sim.time <= 0)) {
      const vitality = (team) => team.reduce((hp, p) => hp + p.hp, 0)
      const margin = blue.length - red.length || vitality(blue) - vitality(red)
      finish(margin === 0 ? -1 : margin > 0 ? 0 : 1)
    }
    eachPlayer(() => spectate(blue))
  }
  function spectate(blue) {
    if (!sim.me.hp && blue.length) {
      // Keep the same teammate when another player drops out of the roster.
      const at = Math.max(0, blue.indexOf(sim.focus))
      sim.focus = blue[(((at + sim.watch) % blue.length) + blue.length) % blue.length]
      sim.watch = 0
    }
  }
  const { animateActor, stepClear } = actorAnimation(sim, { human, local, eye, wall, spring })
  return {
    sim,
    enter,
    eachPlayer,
    own,
    stageFor,
    utilities,
    lenses,
    mods,
    aisleNames,
    kit,
    magnification,
    supply,
    activate,
    requestAim,
    soloRules,
    maxHP,
    atBase,
    doReload,
    reloadDuration,
    lookBy,
    decals,
    nextRound,
    resetLoadout,
    spawn,
    racePoint,
    elapsed,
    placement,
    finish,
    say,
    exitTime,
    hitFeedback,
    knockout,
    damage,
    trace,
    pointsFor,
    footfall,
    player,
    footSound,
    hasEdge,
    update,
    spectate,
    overlap,
    walkable,
    postPath,
    navigation,
    route,
    tread,
    land,
    gravity,
    eye,
    wall,
    canSee,
    shoulderSpace,
    animateActor,
    stepClear,
  }
}
