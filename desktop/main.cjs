const { app, BrowserWindow, Menu, protocol, session, screen, dialog } = require('electron')
const { readFileSync } = require('node:fs')
const { join } = require('node:path')
const { createHash } = require('node:crypto')

const origin = 'crossfall://local/'
const mac = process.platform === 'darwin'
app.enableSandbox()
// This origin stays the same across upgrades and moves of the app bundle.
protocol.registerSchemesAsPrivileged([
  { scheme: 'crossfall', privileges: { standard: true, secure: true } },
])

function gamePage() {
  const html = readFileSync(join(__dirname, 'index.html'), 'utf8')
  const script = html.match(/<script>([\s\S]+?)<\/script>/)[1]
  const hash = createHash('sha256').update(script.replace(/\r\n?/g, '\n')).digest('base64')
  const policy = [
    "default-src 'none'",
    "script-src 'sha256-" + hash + "' 'wasm-unsafe-eval'",
    "style-src 'unsafe-inline'",
    'img-src data: blob:',
    'font-src data:',
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ].join('; ')
  protocol.handle('crossfall', (request) => {
    if (request.url !== origin || request.method !== 'GET') return new Response(null, { status: 404 })
    return new Response(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'Content-Security-Policy': policy,
        'Cache-Control': 'no-store',
        'X-Content-Type-Options': 'nosniff',
      },
    })
  })
}

function restrictAccess() {
  const local = session.defaultSession
  const allowed = (page, permission) =>
    page?.getURL() === origin &&
    ['fullscreen', 'pointerLock', 'clipboard-sanitized-write'].includes(permission)
  local.setPermissionCheckHandler(allowed)
  local.setPermissionRequestHandler((page, permission, respond) => respond(allowed(page, permission)))
  local.on('will-download', (event, item, page) => {
    const url = item.getURL()
    if (
      page?.getURL() !== origin ||
      !(url.startsWith('blob:' + origin) || url.startsWith('data:image/png;base64,'))
    )
      event.preventDefault()
  })
}

function showGame() {
  const { width, height } = screen.getPrimaryDisplay().workAreaSize
  const w = Math.min(1440, Math.floor(width * 0.92))
  const win = new BrowserWindow({
    title: 'Crossfall',
    width: w,
    height: Math.min(Math.round(w * 0.625), Math.floor(height * 0.92)),
    minWidth: Math.min(720, width),
    minHeight: Math.min(450, height),
    backgroundColor: '#09151d',
    show: false,
    webPreferences: {
      sandbox: true,
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      devTools: false,
      navigateOnDragDrop: false,
    },
  })
  win.on('page-title-updated', (event) => event.preventDefault())
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', (e) => e.preventDefault())
  win.once('ready-to-show', () => win.show())
  win.webContents.on('render-process-gone', (_event, details) => {
    if (!win.isDestroyed() && details.reason !== 'clean-exit') {
      dialog.showErrorBox(
        'Crossfall stopped',
        'Please reopen Crossfall to continue from your last save.',
      )
      app.quit()
    }
  })
  win.loadURL(origin).catch(() => {
    dialog.showErrorBox(
      'Crossfall could not start',
      'The game files could not be loaded. Please get a fresh copy.',
    )
    app.quit()
  })
}

if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    const [win] = BrowserWindow.getAllWindows()
    if (win?.isMinimized()) win.restore()
    win?.focus()
  })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(() => {
    gamePage()
    restrictAccess()
    Menu.setApplicationMenu(
      mac
        ? Menu.buildFromTemplate([
            { role: 'appMenu' },
            { role: 'editMenu' },
            { label: 'View', submenu: [{ role: 'togglefullscreen' }] },
            { role: 'windowMenu' },
          ])
        : null,
    )
    showGame()
  })
}
