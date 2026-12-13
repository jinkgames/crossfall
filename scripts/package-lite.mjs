// Package only the built app or the public web files. Never copy a checkout or a profile.
import { execFileSync } from 'node:child_process'
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { resolve } from 'node:path'

const [, , kind, target] = process.argv
const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: 'inherit' })
const stage = mkdtempSync('dist/package-')
mkdirSync('play', { recursive: true })
function archive(name) {
  const output = resolve('play', 'Crossfall-' + name + '.zip')
  rmSync(output, { force: true })
  if (process.platform === 'win32') {
    process.env.CROSSFALL_ZIP = output
    run(
      'powershell.exe',
      ['-NoProfile', '-Command', 'Compress-Archive -Path * -DestinationPath $env:CROSSFALL_ZIP'],
      stage,
    )
  } else if (name.startsWith('Mac-'))
    run('ditto', ['-c', '-k', '--sequesterRsrc', '--keepParent', 'Crossfall.app', output], stage)
  else run('zip', ['-q', '-X', '-r', output, '.'], stage)
  console.log(output)
}

try {
  if (kind === 'pwa') {
    for (const name of ['index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'sw.js'])
      copyFileSync('dist/pwa/' + name, stage + '/' + name)
    copyFileSync('pwa/README.txt', stage + '/README.txt')
    archive('PWA')
  } else if (kind === 'desktop') {
    const cross = target === 'x86_64-pc-windows-gnu'
    if (target && !cross) throw Error('Use the native target or x86_64-pc-windows-gnu.')
    const mac = !cross && process.platform === 'darwin'
    if (!mac && !cross && !(process.platform === 'win32' && process.arch === 'x64'))
      throw Error('Build on a Mac or x64 Windows.')
    // Keep Cargo's output path in sync with the archive input even with a global target directory.
    process.env.CARGO_TARGET_DIR = resolve('src-tauri/target')
    run('cargo', ['build', '--release', '--locked', ...(cross ? ['--target', target] : [])], 'src-tauri')
    const bin = 'src-tauri/target/' + (cross ? target + '/' : '') + 'release/'
    if (mac) {
      const contents = stage + '/Crossfall.app/Contents/'
      mkdirSync(contents + 'MacOS', { recursive: true })
      mkdirSync(contents + 'Resources')
      const { version, identifier } = JSON.parse(readFileSync('src-tauri/tauri.conf.json', 'utf8'))
      copyFileSync(bin + 'crossfall', contents + 'MacOS/crossfall')
      copyFileSync('src-tauri/icons/icon.icns', contents + 'Resources/icon.icns')
      writeFileSync(
        contents + 'Info.plist',
        `<?xml version="1.0" encoding="UTF-8"?>
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Crossfall</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleExecutable</key><string>crossfall</string>
<key>CFBundleIdentifier</key><string>${identifier}</string>
<key>CFBundleVersion</key><string>${version}</string>
<key>CFBundleShortVersionString</key><string>${version}</string>
<key>CFBundleIconFile</key><string>icon.icns</string>
<key>NSHighResolutionCapable</key><true/>
<key>NSPrincipalClass</key><string>NSApplication</string>
<key>NSLocalNetworkUsageDescription</key><string>Connect to another player on your network for a direct duel.</string>
</dict></plist>\n`,
      )
      run('codesign', ['--sign', '-', '--force', 'Crossfall.app'], stage)
      archive('Mac-' + process.arch)
    } else {
      copyFileSync(bin + 'crossfall.exe', stage + '/Crossfall.exe')
      // The GNU target links the WebView2 bootstrap library dynamically.
      if (cross || existsSync(bin + 'WebView2Loader.dll'))
        copyFileSync(bin + 'WebView2Loader.dll', stage + '/WebView2Loader.dll')
      archive('Windows-x64')
    }
  } else throw Error('Choose pwa or desktop.')
} finally {
  rmSync(stage, { recursive: true, force: true })
}
