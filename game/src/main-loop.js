// main-loop.js — boots the station, runs the tide clock, and paints
// the room (plus any closeup the keeper is leaning into) each frame.

import { S, resetGame, checkTide, stageForScreenshot } from "./state-and-puzzles.js";
import { drawWholeRoom } from "./room-rendering.js";
import { drawCloseup } from "./closeup-rendering.js";
import { attachInput } from "./input-and-hotspots.js";
import { playCue } from "./audio-synth.js";

const canvas = document.getElementById("room");
const ctx = canvas.getContext("2d");

// The maker's screenshots stage deterministic moments of the real game:
// ?shot=1 cover room, 2 dial closeup, 3 lamp lit and powered, 4 dawn escape.
const shotParam = Number(new URLSearchParams(window.location.search).get("shot"));
const SHOT_FRAME_TIMES = { 1: 2.3, 2: 1.1, 3: 2.6, 4: 3.0 };
const stagedShot = [1, 2, 3, 4].includes(shotParam) ? shotParam : 0;

if (stagedShot) {
  document.body.classList.add("shot-mode");
  stageForScreenshot(stagedShot);
} else {
  resetGame(performance.now());
}

attachInput(canvas, {
  now: () => performance.now(),
  restart: () => resetGame(performance.now()),
});

// A harmless read-only handle so the maker can verify a solve headlessly.
window.__signalStationState = S;

function frame(now) {
  checkTide(now);
  if (S.soundCue) {
    playCue(S.soundCue);
    S.soundCue = null;
  }
  const t = stagedShot ? SHOT_FRAME_TIMES[stagedShot] : now / 1000;
  drawWholeRoom(ctx, t, now);
  if (S.view !== "room" && !S.escaped) drawCloseup(ctx, t);
  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
