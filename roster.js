import { startRegistration, startAuthentication, browserSupportsWebAuthn } from '@simplewebauthn/browser'
import { profile, reconcile } from './progress.js'

// Keep the original key for existing players. The selected slot belongs
// to this tab, so two people on a shared device can play side by side.
const key = (i) => (i ? 'crossfall-local-' + i : 'crossfall-v1')
const selected = 'crossfall-slot'
const draft = 'crossfall-pending'
const signed = 'crossfall-signed'
const slotCount = 3
const local = 'localStorage',
  tab = 'sessionStorage'
function get(store, name) {
  try {
    return JSON.parse(window[store].getItem(name))
  } catch {
    return null
  }
}
// Keep the original bytes recoverable before replacing an unreadable slot.
// If storage is full, leave the damaged save in place and retry next time.
function saveSlot(i, value) {
  const name = key(i)
  try {
    const raw = window.localStorage.getItem(name)
    if (raw !== null) {
      let player
      try {
        player = JSON.parse(raw)
      } catch {}
      if (!player || typeof player !== 'object' || Array.isArray(player))
        window.localStorage.setItem(name + '-corrupt', raw)
    }
    return set(local, name, value)
  } catch {
    return false
  }
}
function set(store, name, value) {
  try {
    if (value === null) window[store].removeItem(name)
    else window[store].setItem(name, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
const equal = (a, b) => JSON.stringify(a) === JSON.stringify(b)
const apply = (row) => ({ id: row.id, rev: row.rev, profile: profile(row.profile) })
async function post(action, body = {}, keepalive = false) {
  let res, value
  try {
    res = await fetch('/player', {
      method: 'POST',
      credentials: 'same-origin',
      redirect: 'error',
      cache: 'no-store',
      keepalive,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, ...body }),
      signal: AbortSignal.timeout(9000),
    })
    value = await res.json()
  } catch {
    throw new Error('Cannot reach the save service. Check your connection and retry.')
  }
  if (!res.ok && !(res.status === 409 && value?.id && action === 'save')) {
    const error = new Error(typeof value?.error === 'string' ? value.error : 'Could not open that save.')
    error.status = res.status
    throw error
  }
  return value
}

// Display, sound and controller calibration stay on this device. Never write
// signed-in progress into a local player's save on the same computer.
const devicePrefs = [
  'vol',
  'amb',
  'cues',
  'music',
  'mute',
  'quality',
  'lens',
  'touch',
  'rate',
  'fps',
  'fov',
  'fovVersion',
  'padSpeed',
  'padDead',
  'padFlip',
  'storyFirst',
]
function device(s) {
  return Object.fromEntries(devicePrefs.map((k) => [k, s[k]]))
}

export class Roster {
  constructor() {
    const last = get(tab, selected) ?? get(local, selected)
    this.slot = Number.isInteger(last) && last >= 0 && last < slotCount ? last : 0
    this.stored = set(tab, selected, this.slot) && set(local, selected, this.slot)
    this.slots = Array.from({ length: slotCount }, (_, i) => get(local, key(i)))
    const earlier = this.slots[this.slot] || {}
    const volume = (v, def) => (Number.isInteger(v) && v >= 0 && v <= 100 ? v : def)
    this.settings = {
      ...profile(earlier),
      vol: volume(earlier.vol, 65),
      amb: volume(earlier.amb, 70),
      cues: volume(earlier.cues, 80),
      music: volume(earlier.music, 65),
      mute: !!earlier.mute,
      fps: +!!earlier.fps,
      rate: earlier.rate,
      padSpeed:
        Number.isInteger(earlier.padSpeed) && earlier.padSpeed >= 30 && earlier.padSpeed <= 210
          ? earlier.padSpeed
          : 100,
      padDead:
        Number.isInteger(earlier.padDead) && earlier.padDead >= 4 && earlier.padDead <= 40
          ? earlier.padDead
          : 16,
      padFlip: +!!earlier.padFlip,
      storyFirst: +!!earlier.storyFirst,
      touch: earlier.touch,
      quality: [0, 1, 2].includes(earlier.quality) ? earlier.quality : 0,
      lens: [0, 1, 2].includes(earlier.lens) ? earlier.lens : 2,
      fov: earlier.fov,
      fovVersion: earlier.fovVersion,
    }
    this.hosted =
      ['https:', 'http:'].includes(location.protocol) &&
      !globalThis.document?.documentElement?.hasAttribute('data-local')
    this.enabled =
      this.hosted && isSecureContext && location.hostname !== '127.0.0.1' && browserSupportsWebAuthn()
    this.onUpdate = () => {}
    this.canSwitch = () => true
    this.message = ''
    this.issue = ''
    this.row = null
    this.loading = null
    this.savedDevice = null
    addEventListener('online', () => {
      if (this.row) this.flush()
      else if (this.message) this.restore()
    })
    addEventListener('storage', (event) => {
      // A sibling tab signed out. Stop publishing immediately, but
      // defer the change of player until the current match ends.
      if (event.storageArea !== localStorage || (event.key && event.key !== signed) || event.newValue)
        return
      this.arriving = null
      if (!this.row) return
      this.revoked = true
      this.finished()
      this.dismiss?.()
      this.settle()
    })
    addEventListener('pagehide', () => this.flush())
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) this.flush()
    })
  }
  get label() {
    if (this.loading || this.arriving) return 'Opening save…'
    if (this.revoked) return 'Signed out'
    if (this.expired) return 'Sign in again'
    if (!this.row) return this.stored && !this.stale ? 'Local profile' : 'This tab only'
    if (this.issue) return 'Sync paused'
    return this.pending || this.writing ? 'Saving…' : 'Synced'
  }
  destination() {
    const slots = this.slots.map((_, i) => get(local, key(i)))
    if (!equal(slots[this.slot], this.slots[this.slot]))
      throw new Error('Your player changed in another tab. Reopen Profiles & saves to continue.')
    const empty = slots.findIndex((s) => !s)
    const fresh = equal(profile(slots[this.slot]), profile())
    const slot = fresh || empty < 0 ? this.slot : empty
    return { slot, before: slots[slot], replace: !fresh && empty < 0 }
  }
  importPlayer(player, { slot, before }) {
    if (this.row || this.loading || this.arriving || this.stale || !equal(get(local, key(slot)), before))
      throw new Error('This slot changed in another tab. Check your profiles and try again.')
    const next = { ...device(this.settings), ...profile(player) }
    if (!saveSlot(slot, next))
      throw new Error('Could not save to this device. Check local storage and retry.')
    this.select(slot)
  }
  select(slot) {
    if (this.row || slot < 0 || slot >= slotCount || this.loading || this.arriving) return
    this.stale = false
    this.slot = slot
    this.slots[slot] = get(local, key(slot)) || this.slots[slot]
    Object.assign(this.settings, profile(this.slots[slot]))
    set(tab, selected, slot)
    set(local, selected, slot)
    this.save()
    this.onUpdate(true)
  }
  save() {
    if (this.revoked) return
    const prefs = device(this.settings)
    if (!this.row) {
      // A second tab might have imported a different player into this slot.
      // Keep this tab playable and exportable without overwriting that save.
      const current = get(local, key(this.slot))
      if (this.stale || (this.stored && current && !equal(current, this.slots[this.slot]))) {
        this.stale = true
        this.slots[this.slot] = current
        return
      }
      const next = { ...prefs, ...profile(this.settings) }
      if (this.stored && equal(current, next)) return
      this.slots[this.slot] = next
      this.stored = saveSlot(this.slot, next)
      return
    }
    if (!equal(this.savedDevice, prefs)) {
      const before = get(local, key(this.slot)) || this.slots[this.slot]
      this.slots[this.slot] = { ...profile(before), ...prefs }
      if (saveSlot(this.slot, this.slots[this.slot])) this.savedDevice = prefs
    }
    const next = profile(this.settings)
    if (!this.sent && equal(next, this.base)) {
      this.finished()
      return
    }
    this.pending = next
    this.backup()
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.flush(), 420)
    this.onUpdate()
  }
  // The only local copy of a pending cloud save is tab-scoped. Restore
  // it on refresh only after the server confirms the same identity.
  backup() {
    set(tab, draft, { row: this.row, base: this.base, pending: this.pending, sent: this.sent })
  }
  finished() {
    this.pending = this.sent = null
    this.issue = ''
    clearTimeout(this.timer)
    set(tab, draft, null)
    this.onUpdate()
  }
  flush() {
    clearTimeout(this.timer)
    if (this.revoked || this.expired) return Promise.resolve(false)
    if (this.writing) return this.writing
    if (!this.pending || !this.row) return Promise.resolve(true)
    this.writing = this.push().then((ok) => {
      this.writing = null
      this.onUpdate()
      return ok
    })
    return this.writing
  }
  async push() {
    try {
      for (let attempt = 0; attempt < 5; attempt++) {
        const { id, rev } = this.row
        const sent = (this.sent ??= { local: this.pending, next: crypto.randomUUID() })
        this.backup()
        const reply = await post(
          'save',
          { id, rev, next: sent.next, profile: reconcile(this.base, sent.local, this.row.profile) },
          true,
        )
        if (this.revoked || this.row?.id !== id) return false
        if (reply.id !== id) throw new Error('Sign in again to continue.')
        this.row = apply(reply)
        this.sent = null
        if (reply.accepted || reply.rev === sent.next) {
          this.base = sent.local
          if (equal(this.base, this.pending)) {
            this.finished()
            this.settle()
            return true
          }
        }
        // If another device saved first, retain the local delta and retry
        // against its revision. Never swap settings during a match.
      }
      throw new Error('Another tab is saving. Retry in a moment.')
    } catch (error) {
      if (this.revoked || !this.row) return false
      this.expired = error.status === 401
      this.issue = error.message
      if (!this.expired) this.timer = setTimeout(() => this.flush(), 15000)
      return false
    }
  }
  async restore() {
    if (!this.enabled || !get(local, signed) || this.row || this.loading) return
    this.loading = post('load')
    this.onUpdate()
    try {
      const value = await this.loading
      if (value.id && get(local, signed)) this.arriving = value
      else if (!value.id) set(local, signed, null)
    } catch {
      this.message = 'Using your local profile until you reconnect.'
    } finally {
      this.loading = null
      this.settle()
      this.onUpdate()
    }
  }
  settle() {
    if (!this.canSwitch()) return
    if (this.revoked) return this.leave(false)
    if (this.arriving) {
      this.use(this.arriving)
      return
    }
    if (!this.row || this.pending || equal(this.base, this.row.profile)) return
    Object.assign(this.settings, this.row.profile)
    this.base = this.row.profile
    this.onUpdate(true)
  }
  use(value) {
    this.arriving = null
    this.expired = this.revoked = false
    this.message = this.issue = ''
    clearTimeout(this.timer)
    this.sent = this.pending = null
    const copy = get(tab, draft)
    this.row = apply(value)
    this.savedDevice = device(this.settings)
    set(local, signed, true)
    if (copy?.row?.id === value.id && copy.pending) {
      this.base = profile(copy.base)
      this.row = apply(copy.row)
      this.sent = copy.sent ? { local: profile(copy.sent.local), next: copy.sent.next } : null
      this.pending = profile(copy.pending)
      Object.assign(this.settings, this.pending)
      this.flush()
    } else {
      set(tab, draft, null)
      this.base = this.row.profile
      Object.assign(this.settings, this.base)
    }
    this.onUpdate(true)
  }
  async access(action, fields) {
    const id = this.row?.id
    try {
      return await post(action, { ...fields, id })
    } catch (error) {
      // A different device may have ended this session. An interrupted
      // WebAuthn prompt, by contrast, does not end a signed-in session.
      if (error.status === 401 && id && this.row?.id === id) {
        this.expired = true
        this.issue = error.message
        this.onUpdate()
      }
      throw error
    }
  }
  async passkey(kind, options) {
    if (!this.enabled || this.loading) throw new Error('Open the hosted game to use a passkey.')
    try {
      if (!options) options = (await this.access('begin', { kind, name: this.settings.name })).options
    } catch (error) {
      // A different tab can finish signing in while this one is open.
      if (kind === 'login' && error.status === 409) {
        const current = await post('load')
        if (current.id) return this.use(current)
      }
      throw error
    }
    let proof
    try {
      proof =
        kind === 'create' || kind === 'add'
          ? await startRegistration({ optionsJSON: options })
          : await startAuthentication({ optionsJSON: options })
    } catch (error) {
      if (error.name === 'InvalidStateError' && kind === 'add')
        throw new Error(
          'This provider already holds your passkey. Choose another provider or security key.',
        )
      if (error.name === 'NotAllowedError' || error.name === 'AbortError')
        throw new Error('Passkey prompt closed. No changes made.')
      throw new Error('This browser could not use a passkey. Try a browser with passkeys enabled.')
    }
    const result = await post('finish', {
      kind,
      proof,
      profile: kind === 'create' ? profile(this.settings) : undefined,
    })
    if (kind === 'erase') this.leave()
    else if (kind === 'login' || kind === 'create') this.use(result)
    else if (kind === 'backup') return result.options
  }
  async logout() {
    if (!this.row) return
    const id = this.row.id
    if (!this.expired && !(await this.flush())) throw new Error(this.issue)
    if (!this.row || this.revoked) return
    try {
      await post('logout', { id })
    } catch (error) {
      if (error.status === 401) return this.leave(false)
      throw error
    }
    this.leave()
  }
  leave(clear = true) {
    this.revoked = this.expired = false
    this.row = this.base = this.arriving = null
    this.finished()
    if (clear) set(local, signed, null)
    const before = get(local, key(this.slot)) || this.slots[this.slot]
    this.stale = false
    this.slots[this.slot] = before
    Object.assign(this.settings, profile(before))
    this.onUpdate(true)
  }
}
