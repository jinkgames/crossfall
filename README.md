# Crossfall

**A first-person arena shooter for up to six friends. Eleven maps, including Rosewater. Twenty stages in Gun Game.**

[**Download latest**](#download-the-latest-build) ([HTML · 3.7 MiB](play/Crossfall.html?raw=1) · [Mac · 3.8 MiB](play/Crossfall-Mac-arm64.zip?raw=1) · [Windows · 5.2 MiB](play/Crossfall-Windows-x64.zip?raw=1) · [PWA · 2.3 MiB](play/Crossfall-PWA.zip?raw=1)) · [Watch the 22-second trailer](play/Crossfall.mp4?raw=1) ([Captions](play/Crossfall.vtt)) · [Play with friends](#play-with-friends)

You’re tied at 19 in **Night Line**. The train rumbles overhead. Then you hear a pair of footsteps in the rain.

<a href="play/Crossfall.mp4?raw=1">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="screens/marathon.jpg">
    <img src="screens/crossfall.webp" width="100%" alt="Race through Gun Game in Vesper and Orchard, cross Saffron and Caldera with your team, then catch the train above Night Line. Select to watch with sound.">
  </picture>
</a>

## Download the latest build

Every download below includes the latest eleven-arena build (**Rosewater** plus the original ten arenas), 20-stage Gun Game Marathon, offline bots, and synthesized stereo sound — no account required.

| Version | Download | Size | How to save and open |
| --- | --- | ---: | --- |
| **Browser · Single HTML** *(recommended)* | [Direct file](play/Crossfall.html?raw=1) · [File page](play/Crossfall.html) | 3.7 MiB | Open the **File page** and click **Download raw file** (or right-click **Direct file → Save Link As…**), then open `Crossfall.html` in Chrome or any WebGL 2 browser. Works offline and for 1v1 duels. |
| **Web app · PWA** | [Download ZIP](play/Crossfall-PWA.zip?raw=1) | 2.3 MiB | Unzip, [serve the extracted folder once](GUIDE.md#install-the-web-app), and install from Chrome or Edge to launch offline from your apps. |
| **Mac · Apple silicon** | [Download ZIP](play/Crossfall-Mac-arm64.zip?raw=1) | 3.8 MiB | Unzip and open **Crossfall.app** (uses macOS WebKit). Locally signed test build — if macOS blocks the first launch, right-click **Crossfall.app → Open**. |
| **Windows · x64** | [Download ZIP](play/Crossfall-Windows-x64.zip?raw=1) | 5.2 MiB | Extract **both files** (`Crossfall.exe` and `WebView2Loader.dll`) into the same folder, then launch **Crossfall.exe** (requires WebView2). Unsigned test build. |

The Mac and Windows packages use **Tauri** and your system web engine instead of bundling Chromium. The Mac app is locally signed without notarization; the Windows build is unsigned and still needs a Windows hardware playtest. If your OS blocks an app download, use the [single HTML file](play/Crossfall.html).

Keep your progress when switching builds: [export your player file](GUIDE.md#move-a-player-between-devices) first, then import it in the new version. [Build the apps yourself](GUIDE.md#lightweight-desktop-app).

### Ways to play

- **Gun Game** · Choose **Match setup → Gun Game → Marathon**. Try **Rosewater** or **Vesper** with Rookie bots. Each elimination advances you to a different weapon, from Firefly to Crown. First to clear all twenty wins. **Classic** is a ten-stage sprint ending on an Edge tag.
- **Elimination** · Choose **Play now** for a five-on-five match. One life per round; first team to four rounds wins.
- **Free roam** · Pick any map in **Match setup** (try **Rosewater** for the stained-glass pool hall) and explore without a timer or opponents. Press **H** for Photo mode.

![The opening stage of a Gun Game Marathon at dusk in Vesper](screens/marathon.jpg)

Move with **WASD** and look with the mouse. **P** pauses, **V** switches to a shoulder view, and **H** toggles Photo mode in Free roam. You can also [play with a controller](GUIDE.md#play-with-a-controller) or use touch controls.

## Play with friends

Pick the setup that fits your group:

| Group | What you need | Best for |
| --- | --- | --- |
| **2 friends (Direct duel)** | The downloaded [Crossfall.html](play/Crossfall.html) file in **Chrome** (no server needed) | Quick 1v1 Elimination or Gun Game with private codes |
| **2 to 6 friends (Party)** | A shared Crossfall server ([Run locally](#run-locally) or a hosted Worker) | Group lobbies, team matches vs bots, split teams, or Gun Game with invite links and relay fallback |

### 1v1 Direct duel (no server required)

1. Both players download [**Crossfall.html**](play/Crossfall.html) (**Download raw file**) and open it in **Chrome** (or Edge).
2. Both choose **Play with friends**.
3. **Host:** choose **Host duel**, pick the arena (including **Rosewater**) and mode (**Elimination**, **Classic**, or **Marathon**), copy the **Host code**, and send it privately to your friend.
4. **Guest:** choose **Join with code**, paste the host code, check that the **six-character label** beside the arena name matches, and send the **Reply code** back.
5. **Host:** paste the reply code and click **Connect**.
6. **Guest** clicks **Ready up**, then **Host** starts the match.

Exchange codes privately — a direct peer-to-peer connection can reveal your IP address to your friend. [Connection guide](GUIDE.md#connections-and-privacy)

### 2–6 friends in a Party (shared server)

1. Open the same Crossfall server URL in everyone’s browser (see [Run locally](#run-locally) to host with `npm run preview`).
2. **Host:** choose **Play with friends → Party**, pick a map and mode (team up against bots, split into rival teams, or race through Gun Game), and share the private invite link.
3. Optional: click **Notify me** before switching tabs to get one quiet alert when everyone is ready. If a friend reloads mid-match, their seat stays held for **20 seconds**. [Party guide](GUIDE.md#host-a-party)

![Six friends in a private party in Saffron](screens/party.jpg)

<details>
<summary>Troubleshooting connections</summary>

- **Wrong or stale reply code:** keep the host window open while waiting. If a reply belongs to a different duel, send the current host code again and paste the new reply. Older HTML downloads can still join without the six-character label.
- **Direct connection blocked:** some networks block peer-to-peer WebRTC. Switch to a shared browser room (**Party**), which automatically falls back to the built-in relay.
- **Desktop app vs. browser:** two copies of `Crossfall.html` in Chrome are the verified path for direct code duels. Desktop app direct pairing varies with the system web engine and local network permissions.

</details>

## Race a friend

Try **Daily Circuit → Classic → 01 Vesper**. Enter **31.58** in **Time to beat**. That’s the time a simulated controller set in our playtest. Can you beat it?

Win a stop to earn a Circuit card. Win all ten to turn it gold. **Marathon** keeps a separate set of times. Choose **Copy time link** to challenge a friend on the same server, or send a friend the card so they can enter the target themselves.

<details>
<summary>See a winning run and a completed Marathon card</summary>

![A Vesper win on a Daily Circuit match card](screens/circuit.jpg)

![A gold Marathon card with a winning time for every stop](screens/marathon-circuit.png)

The game exported this card after ten scripted wins. The total adds the fastest win at each stop. [Daily Circuit guide](GUIDE.md#daily-circuit)

</details>

## Explore Crossfall

**Rosewater** · Enter the palace baths under a stained-glass rose. Cut through the shallow water or follow the columns into the side galleries. In **Free roam**, you start at the pool’s edge. Press **H** to hide the HUD.

![Daylight through the flowered glass roof reflects in the shallow pool at Rosewater](screens/rosewater.jpg)

Choose **Match setup → Free roam** to walk the maps without a clock or opponents. Put on headphones. Follow the bells up to Vesper’s telescope or the sound of the surf down to Sunport. [Listen to a 20-second walk in stereo](play/Crossfall-stereo.wav)

<details>
<summary>The other ten arenas in pictures</summary>

| | |
| --- | --- |
| ![The brass orrery at dusk](screens/vesper.jpg) **Vesper** · Two planets turn above the galleries. | ![The Central Station platform](screens/night-line.jpg) **Night Line** · Watch the last train cross the rain. |
| ![A paper crane mobile above a snowy sorting hall](screens/annex.jpg) **Annex** · A model train loops above the sorting floor. | ![Orange trees and a station clock](screens/orchard.jpg) **Orchard** · A freight car rattles past the glasshouse. |
| ![Bridges across the turbine room](screens/caldera.jpg) **Caldera** · Climb through the steam to the spinning rotor. | ![A tiled fountain below the aqueduct](screens/saffron.jpg) **Saffron** · Find the fountain under the market arches. |
| ![A path through the trees](screens/alder-mill.jpg) **Alder Mill** · Listen for wrens over the footbridge. | ![The lighthouse from the sea wall](screens/sunport.jpg) **Sunport** · Follow the pennants down to the water. |
| ![The central bridge at Spillway](screens/spillway.jpg) **Spillway** · Cross the yard beneath the pipes. | ![A shoulder view under the skylights](screens/foundry.jpg) **Foundry** · Watch the skylight shadows move across the floor. |

[View the arena guide](GUIDE.md#arena-guide)

</details>

<details>
<summary>Try the gear and learn what the blue glow means</summary>

Press **B** in Free roam or solo Elimination to open Supply. Try 14 primaries, six sidearms, five utilities, seven optics and twelve upgrades. The lights on Firefly count down as you play.

![Two protected players in blue on Night Line, with a shield beside the crosshair](screens/shield.jpg)

In solo and party Gun Game, returning players glow blue for up to 1.25 seconds. Attacking ends protection immediately. A little shield and a falling chime tell you when a hit was blocked. [Both courses in order](GUIDE.md#gun-game)

</details>

## Make it yours

Choose from five bot difficulties in **Match setup**. In **Settings**, try Cinema lens effects and [choose a frame rate](GUIDE.md#choose-a-frame-rate) from Display, 60, 120, 240 or Unlimited. Actual frame rates depend on your device, browser and display.

<details>
<summary>Profiles and progress</summary>

![Choosing a violet fox for Orbit’s insignia](screens/profile.jpg)

Pick an insignia and look down at your glove. Keep three [local players](GUIDE.md#your-profile) or sign in with a [passkey](GUIDE.md#keep-access-to-your-profile) on a server with accounts.

</details>

## Run locally

Crossfall uses Three.js, WebGL 2, WebAssembly and Web Audio. To run the current game with rooms, use Node.js 22.13 or later.

```sh
git clone --depth 1 https://github.com/parsakhaz/crossfall.git
cd crossfall
npm ci
npm test
npm run preview
```

[Open Crossfall](http://localhost:8731/) · [Rosewater](http://localhost:8731/?map=rosewater) · [Marathon](http://localhost:8731/?gun=20) · [Classic](http://localhost:8731/?gun=10)

Use two tabs to try a room locally. The preview stores profiles in a private SQLite file. A party across computers needs a server everyone can reach. The [public preview](https://crossfall-spillway.parsakhaz.chatgpt.site/) still runs the earlier five-arena build.

<details>
<summary>Builds and checks</summary>

| Command | What it does |
| --- | --- |
| `npm run build` | Builds the game, web app and room server. |
| `npm test` | Checks gameplay, rendering, profiles, invitations and rooms. |
| `npm run test:rooms` | Simulates 250 isolated rooms on one machine. |
| `npm run package:offline` | Refreshes the standalone HTML in `play/`. |
| `npm run package:pwa` | Packages the installable web app. |
| `npm run package:lite` | Packages the native Tauri app with Rust. |

[Build guide](GUIDE.md#build) · [Electron alternative](GUIDE.md#desktop-app) · [Design and credits](GUIDE.md#reference-notes) · [Development handoff](ASTRA_HANDOFF.md)

</details>
