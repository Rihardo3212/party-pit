<div align="center">

# 🎉 Party Pit

**The party game where your phone is the controller.**

One screen everyone can see shows the game. Everyone else joins from their phone with a room code. No app to install, no accounts.

[![Play now](https://img.shields.io/badge/▶_Play_now-rihardo3212.github.io%2Fparty--pit-ff4757?style=for-the-badge)](https://rihardo3212.github.io/party-pit/)

[![Deploy](https://github.com/Rihardo3212/party-pit/actions/workflows/deploy.yml/badge.svg)](https://github.com/Rihardo3212/party-pit/actions/workflows/deploy.yml)
![Svelte 5](https://img.shields.io/badge/Svelte-5-ff3e00?logo=svelte&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646cff?logo=vite&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Realtime_Database-ffca28?logo=firebase&logoColor=black)

<img src="docs/images/gameplay.png" alt="A Brain Board question on the big screen, with a player's phone showing the buzzer" width="900">

</div>

---

## Contents

- [How it works](#how-it-works)
- [Games](#games)
- [Features](#features)
- [Getting started](#getting-started)
- [Firebase setup](#firebase-setup)
- [Deployment](#deployment)
- [Scripts and testing](#scripts-and-testing)
- [Project structure](#project-structure)
- [Credits](#credits)

## How it works

1. **Host:** open Party Pit on a laptop or TV and press **Host a game**. A room code and QR code appear.
2. **Join:** everyone scans the QR code or enters the code on their phone.
3. **Play:** the first player to join is the VIP. They pick the game and start it, and play like everyone else.

| Players | How it plays |
| --- | --- |
| 1–4 | Everyone plays for themselves |
| 5–16 | Everyone picks a team; points go to the team |
| Late or extra | Up to 40 more people can join the audience and back a player |

<div align="center">
<img src="docs/images/home.png" alt="The Party Pit home page with the Big screen and Phone panels and the game list" width="640">
</div>

## Games

Twenty-six games in four groups, plus **🎉 Party Mix**, which plays a bit of every game back to back (with customizable group filters).

### 🧠 Trivia

| Game | | Players |
| --- | --- | :---: |
| ⚔️ **Showdown** | Spin, bet, answer. Then the top two fight it out. | 1+ |
| 🧠 **Brain Board** | Pick a tile, buzz first, answer fast. Ends with a betting final round. | 1+ |
| 🥧 **Wedge Rush** | Spin, answer at once, grab the wedges. Fill your pie to win. | 1+ |
| 🪜 **Clue Ladder** | Fewer clues, more points. How brave are you? | 1+ |
| 🏅 **Top 5** | Five are in the list. Five are fakes. | 1+ |
| ⚖️ **Higher or Lower** | Which is bigger, older, taller? Quick! | 1+ |
| 🗂️ **Two Buckets** | IKEA or Swedish town? Sort fast! | 1+ |
| 🔨 **Bid & Name** | Bid high, then prove you can name them all. | 1+ |
| 🤥 **Fake Out** | Write a believable lie. Find the truth. | 2+ |
| 📍 **Pin Drop** | Where in the world is this? Drop a pin. | 1+ |
| 🎯 **Closest Call** | Guess the number. Closest wins. | 1+ |
| 📅 **Timeline** | Put history in order. Oldest first! | 1+ |
| 🔍 **Pixel Peek** | What is it? Buzz before it gets easy. | 1+ |
| 🎶 **Hum Hunt** | Name that tune! | 1+ |

### 💬 Social

| Game | | Players |
| --- | --- | :---: |
| 📸 **Caption Clash** | Caption the scene, then battle head to head. | 2+ |
| 📝 **Who Wrote That?** | How well do you know your friends? | 3+ |
| 🕵️ **Odd One Out** | One of you is the spy. Who? | 3+ |
| 🌶️ **Hot Take** | Do you know what your friends think? | 3+ |
| 🤝 **Who Knows Who** | How well do you know your friends? | 3+ |
| 🤫 **Inside Jokes** | Your own questions. Your own jokes. | 2+ |

### ✏️ Drawing

| Game | | Players |
| --- | --- | :---: |
| ✏️ **Doodle Dash** | One draws, everyone else guesses. | 2+ |
| 🎭 **Emoji Charades** | Clues in emojis only. Can they guess it? | 2+ |
| 🔗 **Scribble Chain** | Draw it, guess it, pass it on. | 3+ |
| 🧠 **Memory Sketch** | Look, remember, redraw. | 1+ |

### ⚡ Action

| Game | | Players |
| --- | --- | :---: |
| ⚡ **Reflex Rumble** | Fast fingers win. No brains needed. | 1+ |
| 🃏 **Blackjack** | Get close to 21. Beat the robot. | 1+ |

## Features

- **No install:** runs in the browser on the big screen and on every phone.
- **Teams and audience:** switches to teams at 5 players; latecomers watch and cheer as the audience.
- **Presenter:** Lewis hosts the show with recorded voice lines, music and sound effects.
- **Awards and rematch:** end-of-game awards, a scoreboard for the night, and a one-tap rematch.
- **Remote play:** "Show the big screen here" lets remote players watch the game on their own computer and play on their phone.
- **Scales to any TV:** the host screen is laid out for 16:9 and scales up to fill 4K screens.

## Getting started

Requires [Node.js](https://nodejs.org/) 22.

```bash
npm install
```

```bash
npm run dev
```

Open the address Vite prints. To play with phones on the same Wi-Fi, open the **Network** address on the big screen so the QR code points to it.

> [!TIP]
> Without a Firebase config the game runs in **local test mode**: the host and the players have to be tabs in the same browser. Handy for development, no setup needed.

## Firebase setup

Phones talk to the big screen through a Firebase Realtime Database.

1. In the [Firebase console](https://console.firebase.google.com), create a project.
2. Go to **Build → Authentication → Get started → Sign-in method** and enable **Anonymous** sign-in (silent per-tab session auth — players still never create accounts or see a login screen).
3. Go to **Build → Realtime Database → Create database** and start in locked mode.
4. In the **Rules** tab, paste the contents of [`database.rules.json`](database.rules.json) and press **Publish**.
5. Go to **Project settings → Your apps → Web (`</>`)** and register the app.
6. Put the config, including `databaseURL`, in [`src/firebase-config.js`](src/firebase-config.js).

> [!IMPORTANT]
> For an existing live Firebase project, **enable Anonymous Authentication in Firebase Console BEFORE publishing the updated `database.rules.json`**, so live players aren't rejected by `auth != null` rules. The client code (`src/lib/db.js`) falls back gracefully if Anonymous Auth isn't enabled yet while older rules are still active.

> [!NOTE]
> Firebase web keys are public by design. The database rules decide what is allowed.

## Deployment

[`.github/workflows/deploy.yml`](.github/workflows/deploy.yml) builds the game and publishes it to GitHub Pages on every push to `main`. To turn it on for a fork: **Settings → Pages → Source: GitHub Actions**.

## Scripts and testing

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server, reachable from phones on your network |
| `npm run build` | Build the site into `dist/` |
| `npm run preview` | Serve the built site |
| `npm run bots` | Bots play every game, solo and in teams, to catch crashes and games that never end |
| `npm run screens` | Screenshot every game screen on TV and phone into `screens/` (open `screens/index.html`) |

Both test tools take game ids to run only some games, for example `npm run bots -- board peek`. `npm run screens` needs Chrome, Edge or Chromium; set `CHROME=/path/to/browser` to pick one.

Lewis's voice lines are made with a separate tool; see [`tools/voice/README.md`](tools/voice/README.md).

## Project structure

```text
src/
├── pages/          Home, Host (big screen), Play (phone), How to play
├── views/host/     Big-screen views: lobby, team draw, one stage per game, end screen, scoreboard
├── views/phone/    Phone views, one per game
├── components/     Shared UI: logo, avatars, board, wheel, pie, map, canvas, mode picker…
├── engine/         Game rules: core.js (lobby, teams, scoring, end) and one file per game
├── content/        Questions, facts, words and presenter lines
└── lib/            Database, sound, music, modes, room helpers, brand name
tools/              Bot players, screen check, voice line generator
public/             Favicon, Pin Drop places, voice clips
```

## Credits

Made by **Riddo**.

Built with [Svelte](https://svelte.dev), [Vite](https://vite.dev) and [Firebase](https://firebase.google.com). Maps by [Leaflet](https://leafletjs.com) with [CARTO](https://carto.com/attributions) Voyager tiles and © [OpenStreetMap](https://www.openstreetmap.org/copyright) contributors. Fonts: [Lilita One](https://fonts.google.com/specimen/Lilita+One) and [Nunito](https://fonts.google.com/specimen/Nunito). Lewis's voice is synthetic, made with [Chatterbox](https://github.com/resemble-ai/chatterbox) from a [Kokoro](https://github.com/hexgrad/kokoro) voice.
