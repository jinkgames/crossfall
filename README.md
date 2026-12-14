# Crossfall

**A first-person arena shooter for up to six friends. Eleven maps. Twenty stages in Gun Game.**

[**Download the game** · HTML, 3.7 MiB](play/Crossfall.html?raw=1) · [Watch the 22-second trailer with sound](play/Crossfall.mp4?raw=1) · [Captions](play/Crossfall.vtt) · [Install the app](#install-the-app) · [Play with friends](#play-with-friends)

You’re tied at 19 in **Night Line**. The train rumbles overhead. Then you hear a pair of footsteps in the rain.

<a href="play/Crossfall.mp4?raw=1">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="screens/marathon.jpg">
    <img src="screens/crossfall.webp" width="100%" alt="Race through Gun Game in Vesper and Orchard, cross Saffron and Caldera with your team, then catch the train above Night Line. Select to watch with sound.">
  </picture>
</a>

## Start playing

[Save Crossfall.html](play/Crossfall.html?raw=1) and open it in Chrome or another WebGL 2 browser. If GitHub shows the file page, choose **Download raw file**. The one file includes every map, the bots and the sound. You can play offline without an account.

- **Gun Game** · Choose **Match setup → Gun Game → Marathon**. Try Vesper with Rookie bots. Each elimination takes you to a different gun, from Firefly to Crown. First to clear all twenty wins. **Classic** is a ten-stage sprint with one last Edge tag.
- **Elimination** · Choose **Play now** for a five-on-five match at Alder Mill. You get one life each round. First team to four rounds wins.
- **Free roam** · Pick a map in **Match setup** and explore it without a timer or opponents. Press **H** for Photo mode.

![The opening stage of a Gun Game Marathon at dusk in Vesper](screens/marathon.jpg)

Move with **WASD** and look with the mouse. **P** pauses and **V** switches to a shoulder view. You can also [play with a controller](GUIDE.md#play-with-a-controller) or use touch controls.

## Install the app

| Download | Size | How to play |
| --- | ---: | --- |
| [Web app · PWA](play/Crossfall-PWA.zip?raw=1) | 2.3 MiB | [Serve the extracted folder once](GUIDE.md#install-the-web-app), then install from Chrome or Edge. Reopen from your apps offline. |
| [Mac · Apple silicon](play/Crossfall-Mac-arm64.zip?raw=1) | 3.8 MiB | Unzip and open **Crossfall.app**. Uses the Mac’s WebKit. |
| [Windows · x64](play/Crossfall-Windows-x64.zip?raw=1) | 5.2 MiB | Extract **both files** into one folder. Start **Crossfall.exe** with WebView2 installed. |

The two desktop downloads use **Tauri** and the web engine already on your computer. These are test builds. The Mac app has a local signature and no notarization. The Windows app is unsigned and still needs a Windows playtest. If your system blocks a download, try the [single HTML file](play/Crossfall.html?raw=1).

Keep your progress when switching versions. [Export your player file](GUIDE.md#move-a-player-between-devices) first, then import it on the new device. [Build the apps yourself](GUIDE.md#lightweight-desktop-app).

## Play with friends

| Who’s playing? | Where to start |
| --- | --- |
| Two friends with the HTML download | Open the game in Chrome on both computers and choose **Play with friends**. One picks **Host duel**, the other **Join with code**. |
| Two to six friends on a shared server | Choose **Play with friends → Party**. Send the private link. Team up against bots, split into rival teams or race through Gun Game. |

**Joining a duel** · The guest pastes the host code and sends the reply back. The host pastes the reply and chooses **Connect**. The guest selects **Ready up**, then the host starts. Check that the six characters beside the arena name match. Exchange codes privately. A direct connection can reveal your IP address. [Connection guide](GUIDE.md#connections-and-privacy)

**Hosting a party** · Choose **Notify me** before switching tabs. You’ll get one alert when everyone is ready. A guest who refreshes has 20 seconds to return. [Party guide](GUIDE.md#host-a-party)

![Six friends in a private party in Saffron](screens/party.jpg)

<details>
<summary>What if the codes don’t work?</summary>

Keep the host window open. If the reply belongs to another duel, send the current code again and paste the new reply. Older downloads can join without a label.

If the devices can’t connect directly, try a shared browser room with relay support. For direct duels, two copies of the HTML played together in Chrome on our test Mac. Desktop connectivity varies with the web engine and local network permissions.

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
