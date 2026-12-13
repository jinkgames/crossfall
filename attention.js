// One waiting room per tab. Never subscribe, store a preference or put an
// invite, callsign or room identifier on someone's lock screen.
let bell, notice, oldTitle
let armed = false,
  pending = false,
  tabOnly = false

function dismiss() {
  if (oldTitle === undefined) return
  document.title = oldTitle
  oldTitle = undefined
  notice?.close()
  notice = null
}
function back() {
  if (!document.hidden && document.hasFocus()) dismiss()
}
window.addEventListener('focus', back)
document.addEventListener('visibilitychange', back)

export function stopAlerts() {
  dismiss()
  bell = null
  armed = pending = false
}

function paint() {
  const label = tabOnly ? 'Tab alert' : 'Notify me'
  bell.textContent = pending ? 'Asking…' : armed ? (tabOnly ? 'Tab on' : 'Alert on') : label
  bell.setAttribute('aria-label', label)
  bell.title = armed
    ? 'Cancel this alert'
    : tabOnly
      ? 'Change the tab title once when everyone is ready in the background'
      : 'Show one notification if everyone gets ready while you’re away'
  bell.setAttribute('aria-pressed', String(armed))
  bell.classList.toggle('on', armed)
}

export function offerAlert(copy) {
  // The host can visit Manage and return without losing the alert.
  if (!bell) {
    bell = document.createElement('button')
    bell.id = 'readyBell'
    bell.className = copy.className
    tabOnly = !window.isSecureContext || !window.Notification || Notification.permission === 'denied'
    bell.onclick = async () => {
      if (pending) return
      if (!armed && !tabOnly && Notification.permission !== 'granted') {
        const request = {}
        pending = request
        paint()
        let answer
        try {
          answer = await Notification.requestPermission()
        } catch {}
        // The host may already have left, or the room may be ready.
        if (pending !== request) return
        pending = false
        if (answer !== 'granted') {
          tabOnly = true
          return paint()
        }
      }
      armed = !armed
      paint()
    }
    paint()
  }
  copy.after(bell)
}

export function checkAlert(ready) {
  if (!bell || bell.disabled === !!ready) return
  bell.disabled = !!ready
  if (!ready) return dismiss()
  const send = armed && (document.hidden || !document.hasFocus())
  armed = pending = false
  paint()
  if (!send) return
  oldTitle = document.title
  document.title = 'Everyone is ready · Crossfall'
  if (tabOnly) return
  try {
    notice = new Notification('Crossfall', { body: 'Everyone is ready to play.', silent: true })
    notice.onclick = () => {
      window.focus()
      dismiss()
    }
  } catch {
    // Some mobile browsers expose the API but require a push service.
    tabOnly = true
    paint()
  }
}
