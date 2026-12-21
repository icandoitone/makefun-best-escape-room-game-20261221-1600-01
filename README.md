# The Sunken Signal Station

[![make.fun · best-escape-room-game-20261221-1600](https://make.fun/badge/best-escape-room-game-20261221-1600.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![rank](https://make.fun/badge/best-escape-room-game-20261221-1600/icandoitone/makefun-best-escape-room-game-20261221-1600-01/rank.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)
[![reward](https://make.fun/badge/best-escape-room-game-20261221-1600/icandoitone/makefun-best-escape-room-game-20261221-1600-01/reward.svg)](https://make.fun/bounty/best-escape-room-game-20261221-1600?utm_source=github&utm_medium=readme&utm_campaign=best-escape-room-game-20261221-1600)

An original one-room escape game, built for the make.fun bounty
[best-escape-room-game-20261221-1600](https://make.fun/bounty/best-escape-room-game-20261221-1600).

You are the night keeper of a small coastal signal station, and the hatch has
locked behind you as the tide climbs the iron wall. The sea is coming up the
porthole glass. You have about ten gentle minutes before the water reaches
the door sill — work the room, chain its clues, and slip out into the dawn.

Everything is drawn and sounded live in code: riveted iron walls, rain on the
porthole, a sweeping signal lamp, harbour buoys, and a WebAudio soundscape of
sea wash, brass dials, clunks and chimes. No images, no audio files, no
network — `game/index.html` plays offline in desktop Chrome from any static
server.

## How to play

- **Mouse** — hover anything labelled in brass; click to examine, open, wind,
  fit or turn. Closeups (drawer, chart, note, hatch) open over the room.
- **1–4** — select an inventory item and hear what the keeper makes of it.
  The note opens to read.
- **H** — ask for a hint. Hints have a cooldown, and the button starts to
  glow once the room has stalled for a minute.
- **R** — restart the night.
- **Esc** — step back from a closeup.
- In the hatch closeup, number keys type on the keypad and ←/→ turn the wheel.

The HUD keeps the whole escape in view: three lock pips, a tide gauge, the
clock, your inventory, the current objective, and the keeper's running
narration. Wrong attempts answer back — nothing can soft-lock.

## The puzzle chain (spoilers)

1. **Lock 1 — the brass drawer.** Three symbol dials. The clue is hidden in
   plain sight: the tide chart pinned beside the porthole has three marks
   circled in red, top to bottom — **wave, moon, shell**. Set the dials so
   and pull the handle for a crank handle, a brass key and a keeper's note.
2. **Lock 2 — lamp and power.** Fit the crank to the signal lamp and wind it.
   The beam sweeps the harbour and lights the buoys in order — **7, 3, 9** —
   and glints on a locked maintenance panel. The brass key (stamped PANEL)
   opens it; inside is a ceramic fuse. Seat the fuse in the fuse box and the
   hatch keypad wakes.
3. **Lock 3 — the hatch.** Key in the buoy digits **7-3-9** to draw the
   bolts, then turn the great wheel the way the arrows worn into its rim
   show: **clockwise, clockwise, counter-clockwise**. The hatch sighs open
   onto dawn, and you are rated on time, hints and wrong turns.

## Layout

- `game/index.html` + `game/style.css` — the page shell.
- `game/src/state-and-puzzles.js` — keeper state, the three locks, hints, tide.
- `game/src/room-rendering.js` — the one room in a single frame, HUD, inventory.
- `game/src/closeup-rendering.js` — drawer, chart, note and hatch closeups.
- `game/src/input-and-hotspots.js` — mouse hotspots and keyboard controls.
- `game/src/audio-synth.js` — all sound synthesised with WebAudio.
- `game/src/main-loop.js` — boot, tide clock, frame loop.
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`.

Screenshot staging: `game/index.html?shot=1..4` renders deterministic moments
(cover room, dial closeup, lamp lit and powered, dawn escape) from the same
game code, which is how the entry screenshots were taken.

## License

MIT — see `LICENSE`.
