# Introducing Crossfall

**A browser FPS for the friend who always asked for one more round.**

[Play Crossfall](https://crossfall-spillway.parsakhaz.chatgpt.site) · [Player guide](GUIDE.md) · [Run locally](#run-locally)

![Crossfall cover art showing a masked competitor overlooking the dam](cover.jpg)

**December 12, 2026** — Crossfall is live on desktop and mobile. Open a tab, pick an arena and send a friend a room link. You each get one life per round. First to four wins.

We built Crossfall for the kind of match you could squeeze in between classes. The first round takes seconds to start. By the third, you know exactly which friend keeps taking the stairs.

## Two arenas, two ways to listen

On **Spillway**, wind and rushing water fill the gaps between short, distant echoes. In **Foundry**, machinery hums under the galleries and sound lingers a little longer. Walk from the yard onto a crate, then climb the metal stairs. Even with your eyes on the bridge, you can hear the surface change.

The browser synthesizes every sound. Headphones help place footsteps to your left or right. You can adjust the ambience and interface cues independently, or check your stereo mix in **Settings → Sound**.

## Your first match

- **Bring a friend.** Choose **Play a friend → Create room → Copy link**. Your friend opens the invite, joins and selects **Ready up**. Select **Start duel** when you're both ready.
- **Jump into a team game.** Choose **Play now** for 5v5 with bots, or pick 3v3 or 6v6 in **Match setup**. Each round lasts up to 90 seconds.
- **Learn the map.** Choose **Match setup → Free roam** to explore without a clock or opponents.

On desktop, use WASD and the mouse. On a phone, turn it sideways and use the touch controls. Open **Pause → Field of view** to preview a wider angle while the match is paused.

Send room links only to friends you trust. Direct connections can reveal your IP address to the other player. The [player guide](GUIDE.md) covers connection modes, controls and privacy.

## Run locally

Use Node.js 22.13 or later and a WebGL 2 browser.

```sh
npm ci
npm test
npm run preview
```

Open [localhost](http://127.0.0.1:8731) in two tabs to try a duel. The preview uses an in-memory SQLite database. For solo play, `npm run build` also produces a self-contained `dist/index.html` you can open offline.

Crossfall is an independent game built with Three.js and Web Audio. See [the design notes](GUIDE.md#reference-notes) for the movement references, original arena design and asset credits.
