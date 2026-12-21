// input-and-hotspots.js — mouse over the room, keys on the keeper's behalf.
// Every hotspot answers at once: a label on hover, a sound and a sentence
// on click. Nothing here can soft-lock the night.

import {
  S, ITEM_CATALOGUE, say, turnDial, pullDrawerHandle, useSignalLamp,
  openMaintenancePanel, installFuse, pressKeypadDigit, clearKeypad,
  turnHatchWheel, requestHint,
} from "./state-and-puzzles.js";
import { ROOM_LAYOUT } from "./room-rendering.js";
import { CLOSEUP_LAYOUT } from "./closeup-rendering.js";
import { wakeAudio } from "./audio-synth.js";

const INVENTORY_SLOTS = ["crank", "key", "note", "fuse"];

function roomHotspots() {
  return [
    { rect: ROOM_LAYOUT.chart, label: "Tide chart — read it", act: (now) => { S.view = "chart"; say("The chart, circled in red. Someone wanted this read.", now); } },
    { rect: ROOM_LAYOUT.drawer, label: S.drawerOpen ? "Brass drawer — open" : "Brass drawer — three dials", act: (now) => { S.view = "drawer"; say(S.drawerOpen ? "The open drawer, smelling of machine oil." : "Three brass dials. The chart knows their order.", now); } },
    { rect: ROOM_LAYOUT.porthole, label: "Porthole — the rising tide", act: (now) => say(S.lampLit ? "Buoys 7, 3 and 9 ride the swell, still lit in your mind." : "Rain, moon, and water climbing the glass. The buoys out there are dark shapes.", now) },
    { rect: ROOM_LAYOUT.lamp, label: S.lampLit ? "Signal lamp — wind again" : "Signal lamp", act: (now) => useSignalLamp(now) },
    { rect: ROOM_LAYOUT.fuseBox, label: S.fuseInstalled ? "Fuse box — humming" : "Fuse box — one slot empty", act: (now) => installFuse(now) },
    { rect: ROOM_LAYOUT.panel, label: S.panelOpen ? "Maintenance panel — open" : "Locked panel", act: (now) => openMaintenancePanel(now) },
    { rect: ROOM_LAYOUT.hatch, label: "Hatch — keypad and wheel", act: (now) => { S.view = "hatch"; say(S.fuseInstalled ? "The keypad glows. The wheel's rim is worn with arrows." : "A dead keypad and a wheel that will not move. Power first.", now); } },
    { rect: { x: 388, y: 506, w: 150, h: 100 }, label: "Crates — oil, rope, biscuits", act: (now) => say("Lamp oil, spare rope, and biscuits older than the station. Nothing that opens a hatch.", now) },
  ];
}

function inside(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
}

function inventorySlotAt(x, y) {
  for (let i = 0; i < INVENTORY_SLOTS.length; i += 1) {
    const rect = { x: 150 + i * 118, y: ROOM_LAYOUT.inventoryBar.y + 12, w: 108, h: 72 };
    if (inside(rect, x, y)) return INVENTORY_SLOTS[i];
  }
  return null;
}

function selectItem(id, now) {
  if (!S.inventory.includes(id)) {
    say(id === "fuse" && S.fuseInstalled ? "The fuse is fitted and humming in its box." : "That slot is empty — the room is still keeping it.", now, "clunk");
    return;
  }
  S.selectedItem = id;
  if (id === "note") {
    S.view = "note";
    say("The last keeper's handwriting, steady as a tide table.", now);
    return;
  }
  say(`${ITEM_CATALOGUE[id].name}: ${ITEM_CATALOGUE[id].blurb}`, now);
}

function handleCloseupClick(x, y, now) {
  if (inside(CLOSEUP_LAYOUT.closeButton, x, y) || !inside(CLOSEUP_LAYOUT.panel, x, y)) {
    S.view = "room";
    say("You step back and take in the whole room.", now);
    return;
  }
  if (S.view === "drawer") {
    CLOSEUP_LAYOUT.dialCenters.forEach((dial, i) => {
      if (Math.hypot(x - dial.x, y - dial.y) <= dial.r + 8) turnDial(i, now);
    });
    if (inside(CLOSEUP_LAYOUT.drawerHandleButton, x, y)) pullDrawerHandle(now);
  } else if (S.view === "hatch") {
    for (const key of CLOSEUP_LAYOUT.keypadDigits) {
      if (inside(key, x, y)) pressKeypadDigit(key.digit, now);
    }
    if (inside(CLOSEUP_LAYOUT.keypadClearButton, x, y)) clearKeypad(now);
    if (inside(CLOSEUP_LAYOUT.wheelLeftButton, x, y)) turnHatchWheel("left", now);
    if (inside(CLOSEUP_LAYOUT.wheelRightButton, x, y)) turnHatchWheel("right", now);
  }
}

export function attachInput(canvas, hooks) {
  function toGameCoords(event) {
    const bounds = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - bounds.left) / bounds.width) * canvas.width,
      y: ((event.clientY - bounds.top) / bounds.height) * canvas.height,
    };
  }

  canvas.addEventListener("pointermove", (event) => {
    const { x, y } = toGameCoords(event);
    S.hoverRect = null;
    S.hoverLabel = "";
    if (S.view !== "room" || S.escaped || S.flooded) return;
    for (const spot of roomHotspots()) {
      if (inside(spot.rect, x, y)) {
        S.hoverRect = spot.rect;
        S.hoverLabel = spot.label;
        break;
      }
    }
    canvas.style.cursor = S.hoverRect ? "pointer" : "default";
  });

  canvas.addEventListener("pointerdown", (event) => {
    wakeAudio();
    const now = hooks.now();
    const { x, y } = toGameCoords(event);
    if (inside(ROOM_LAYOUT.hintButton, x, y)) { requestHint(now); return; }
    if (inside(ROOM_LAYOUT.restartButton, x, y)) { hooks.restart(); return; }
    const slot = inventorySlotAt(x, y);
    if (slot) { selectItem(slot, now); return; }
    if (S.escaped || S.flooded) return;
    if (S.view !== "room") { handleCloseupClick(x, y, now); return; }
    for (const spot of roomHotspots()) {
      if (inside(spot.rect, x, y)) { spot.act(now); return; }
    }
    say("Iron, rivets, and the smell of brine. The room's secrets are labelled in brass.", now);
  });

  window.addEventListener("keydown", (event) => {
    wakeAudio();
    const now = hooks.now();
    const key = event.key.toLowerCase();
    if (key === "r") { hooks.restart(); return; }
    if (key === "h") { requestHint(now); return; }
    if (key === "escape") { S.view = "room"; return; }
    if (["1", "2", "3", "4"].includes(key)) {
      selectItem(INVENTORY_SLOTS[Number(key) - 1], now);
      return;
    }
    if (S.view === "hatch" && /^[0-9]$/.test(key)) pressKeypadDigit(Number(key), now);
    if (S.view === "hatch" && key === "arrowleft") turnHatchWheel("left", now);
    if (S.view === "hatch" && key === "arrowright") turnHatchWheel("right", now);
  });
}
