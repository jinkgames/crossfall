import { packager } from '@electron/packager'
import { flipFuses, FuseVersion, FuseV1Options as fuse } from '@electron/fuses'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { makeIcon } from './icon.mjs'

const root = import.meta.dirname
const [platform = process.platform, arch = platform === 'win32' ? 'x64' : process.arch] =
  process.argv.slice(2)
if (!['win32', 'darwin'].includes(platform) || !['arm64', 'x64'].includes(arch))
  throw Error('Expected darwin or win32 and arm64 or x64.')
const mac = platform === 'darwin'
if (mac && process.platform !== 'darwin') throw Error('Build the app on a Mac for local signing.')
const { name, productName, version, main } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const scratch = mkdtempSync(join(tmpdir(), 'crossfall-'))
try {
  // Copy only the executable and the offline page into the application.
  // A checkout may also contain save files, recordings and server secrets.
  const dir = join(scratch, 'payload')
  mkdirSync(dir)
  writeFileSync(join(dir, 'package.json'), JSON.stringify({ name, productName, version, main }))
  copyFileSync(join(root, main), join(dir, main))
  copyFileSync(join(root, '../dist/index.html'), join(dir, 'index.html'))
  const [result] = await packager({
    dir,
    platform,
    arch,
    name: productName,
    asar: true,
    prune: false,
    overwrite: true,
    electronVersion: '45.7.0',
    appBundleId: 'com.parsakhaz.crossfall',
    appCategoryType: 'public.app-category.games',
    extendInfo: {
      NSLocalNetworkUsageDescription:
        'Direct duels connect to another player on your network when you exchange connection codes.',
    },
    win32metadata: { CompanyName: 'parsakhaz', FileDescription: productName },
    appVersion: version,
    icon: makeIcon(scratch, mac),
    out: join(root, 'out'),
  })
  const game = join(result, productName + (mac ? '.app' : '.exe'))
  await flipFuses(game, {
    version: FuseVersion.V1,
    resetAdHocDarwinSignature: mac,
    [fuse.RunAsNode]: false,
    [fuse.EnableNodeOptionsEnvironmentVariable]: false,
    [fuse.EnableNodeCliInspectArguments]: false,
    [fuse.EnableEmbeddedAsarIntegrityValidation]: true,
    [fuse.OnlyLoadAppFromAsar]: true,
    [fuse.GrantFileProtocolExtraPrivileges]: false,
  })
  console.log('Created', game)
} finally {
  rmSync(scratch, { recursive: true, force: true })
}
