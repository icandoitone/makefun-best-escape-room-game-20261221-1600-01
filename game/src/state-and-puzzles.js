// state-and-puzzles.js — the keeper, the tide, and the three locks.
// Lock 1: a brass drawer whose three symbol dials copy the tide chart.
// Lock 2: the signal lamp, cranked by hand, lights the harbour buoys and
//         glints on a locked panel hiding the hatch fuse.
// Lock 3: the powered keypad takes the buoy digits, then the hatch wheel
//         must be turned the way its worn rim arrows show.

export const DIAL_SYMBOLS = [
  { id: "wave", label: "Wave" },
  { id: "moon", label: "Moon" },
  { id: "shell", label: "Shell" },
  { id: "anchor", label: "Anchor" },
  { id: "star", label: "Star" },
  { id: "gull", label: "Gull" },
];
// The chart's three red-circled marks, read left to right: wave, moon, shell.
export const DIAL_ANSWER = [0, 1, 2];
export const BUOY_DIGITS = [7, 3, 9]; // painted on the buoys, lit in this order
export const WHEEL_SEQUENCE = ["right", "right", "left"]; // arrows worn into the rim
export const TIDE_LIMIT_MS = 10 * 60 * 1000; // gentle: ten minutes to the sill

export const ITEM_CATALOGUE = {
  crank: { name: "Crank handle", blurb: "A heavy iron crank. Its square socket matches the signal lamp." },
  key: { name: "Brass key", blurb: "Small, green at the edges. Stamped: PANEL." },
  note: { name: "Keeper's note", blurb: "“Wind the lamp slow. The harbour answers in numbers.”" },
  fuse: { name: "Ceramic fuse", blurb: "Intact, thank the tide. The fuse box by the hatch wants one." },
};

function freshKeeperState() {
  return {
    view: "room", // room | drawer | chart | note | hatch
    inventory: [],
    selectedItem: null,
    dials: [3, 4, 5], // anchor, star, gull — not the chart's order
    drawerOpen: false,
    crankFitted: false,
    lampLit: false,
    lampWoundAt: -1,
    codeKnown: false,
    panelOpen: false,
    fuseInstalled: false,
    keypadEntry: "",
    keypadUnlocked: false,
    wheelProgress: 0,
    wheelAngle: 0,
    escaped: false,
    flooded: false,
    startedAt: 0,
    finishedElapsedMs: 0,
    toastText: "Locked in. The tide is climbing the station wall — find a way out.",
    toastUntil: 0,
    soundCue: null,
    hintReadyAt: 0,
    lastProgressAt: 0,
    hintsUsed: 0,
    wrongAttempts: 0,
    frozenForShot: false,
    frozenElapsedMs: 0,
    hoverLabel: "",
  };
}

export const S = freshKeeperState();

export function resetGame(now) {
  Object.assign(S, freshKeeperState());
  S.startedAt = now;
  S.lastProgressAt = now;
  S.toastUntil = now + 5200;
}

export function say(text, now, cue = "click") {
  S.toastText = text;
  S.toastUntil = now + 4600;
  S.soundCue = cue;
}

function markProgress(now) {
  S.lastProgressAt = now;
}

export function hasItem(id) {
  return S.inventory.includes(id);
}

export function giveItem(id, now) {
  if (!hasItem(id)) S.inventory.push(id);
  markProgress(now);
}

export function elapsedMs(now) {
  if (S.frozenForShot) return S.frozenElapsedMs;
  if (S.escaped || S.flooded) return S.finishedElapsedMs;
  return Math.max(0, now - S.startedAt);
}

export function tideFraction(now) {
  return Math.min(1, elapsedMs(now) / TIDE_LIMIT_MS);
}

export function checkTide(now) {
  if (!S.escaped && !S.flooded && !S.frozenForShot && elapsedMs(now) >= TIDE_LIMIT_MS) {
    S.flooded = true;
    S.finishedElapsedMs = TIDE_LIMIT_MS;
    S.view = "room";
    say("The sea shoulders the sill and pours in. Press R to try the night again.", now, "flood");
  }
}

export function lockStates() {
  return [
    { label: "LOCK 1 · DRAWER", done: S.drawerOpen },
    { label: "LOCK 2 · POWER", done: S.fuseInstalled },
    { label: "LOCK 3 · HATCH", done: S.escaped },
  ];
}

export function objectiveText() {
  if (S.escaped) return "Out. Dawn, wet boots, and the whole harbour blinking awake.";
  if (S.flooded) return "The station is lost to the tide — press R and keep the lamp lit this time.";
  if (!S.drawerOpen) return "Objective: open the brass drawer. The tide chart is pinned in plain sight…";
  if (!S.crankFitted) return "Objective: fit the crank to the signal lamp and wind it.";
  if (!S.lampLit) return "Objective: wind the lamp and watch what the harbour answers.";
  if (!S.panelOpen) return "Objective: the lamp glinted on a locked panel. Your brass key is stamped PANEL.";
  if (!S.fuseInstalled) return "Objective: seat the fuse in the fuse box to wake the hatch keypad.";
  if (!S.keypadUnlocked) return "Objective: key in the buoy digits the lamp lit, in order.";
  return "Objective: turn the hatch wheel the way its worn rim arrows show.";
}

// --- Lock 1: the symbol drawer -------------------------------------------

export function turnDial(index, now) {
  if (S.drawerOpen) return;
  S.dials[index] = (S.dials[index] + 1) % DIAL_SYMBOLS.length;
  const name = DIAL_SYMBOLS[S.dials[index]].label;
  say(`Dial ${index + 1} clicks round to the ${name}.`, now, "dial");
}

export function pullDrawerHandle(now) {
  if (S.drawerOpen) {
    say("Empty now, except for a smell of machine oil.", now);
    return;
  }
  const matches = S.dials.every((value, i) => value === DIAL_ANSWER[i]);
  if (!matches) {
    S.wrongAttempts += 1;
    say("The drawer rattles and holds. Three symbols, in the chart's order — check the red circles.", now, "clunk");
    return;
  }
  S.drawerOpen = true;
  giveItem("crank", now);
  giveItem("key", now);
  giveItem("note", now);
  say("It slides open: a crank handle, a brass key, and the last keeper's note. Taken.", now, "chime");
}

// --- Lock 2: lamp, panel, fuse -------------------------------------------

export function useSignalLamp(now) {
  if (!S.crankFitted) {
    if (!hasItem("crank")) {
      say("The signal lamp's crank socket is empty. Something heavy once turned here.", now, "clunk");
      return;
    }
    S.crankFitted = true;
    markProgress(now);
    say("The crank seats into the lamp with a solid clunk. Wind it again.", now, "clunk");
    return;
  }
  S.lampLit = true;
  S.lampWoundAt = now;
  S.codeKnown = true;
  markProgress(now);
  say("The lamp sweeps the harbour: buoy 7… buoy 3… buoy 9 — and glints on a locked panel.", now, "chime");
}

export function openMaintenancePanel(now) {
  if (S.panelOpen) {
    say("The panel hangs open. The fuse is already yours.", now);
    return;
  }
  if (!S.lampLit) {
    say("Just another riveted panel — one of dozens. Nothing marks it out… yet.", now, "clunk");
    return;
  }
  if (!hasItem("key")) {
    say("The lamp's glint found it: a keyhole, stamped PANEL. You need its key.", now, "clunk");
    return;
  }
  S.panelOpen = true;
  giveItem("fuse", now);
  say("The brass key turns. Inside, wrapped in oilcloth: a ceramic fuse. Taken.", now, "chime");
}

export function installFuse(now) {
  if (S.fuseInstalled) {
    say("The fuse sits warm and humming. The hatch keypad is awake.", now);
    return;
  }
  if (!hasItem("fuse")) {
    say("The fuse box gapes: one empty ceramic slot, and the hatch keypad is dead without it.", now, "clunk");
    return;
  }
  S.fuseInstalled = true;
  S.inventory = S.inventory.filter((id) => id !== "fuse");
  if (S.selectedItem === "fuse") S.selectedItem = null;
  markProgress(now);
  say("The fuse clicks home. Somewhere in the hatch, relays wake — the keypad glows.", now, "chime");
}

// --- Lock 3: keypad, then the wheel --------------------------------------

export function pressKeypadDigit(digit, now) {
  if (!S.fuseInstalled) {
    say("Dead keys. The keypad needs power from the fuse box first.", now, "clunk");
    return;
  }
  if (S.keypadUnlocked) {
    say("The bolts are already drawn. The wheel is waiting.", now);
    return;
  }
  if (S.keypadEntry.length >= 3) S.keypadEntry = "";
  S.keypadEntry += String(digit);
  if (S.keypadEntry.length < 3) {
    say(`Keypad: ${S.keypadEntry}${"·".repeat(3 - S.keypadEntry.length)}`, now, "dial");
    return;
  }
  if (S.keypadEntry === BUOY_DIGITS.join("")) {
    S.keypadUnlocked = true;
    markProgress(now);
    say("7-3-9. Bolts thud back inside the hatch. Now the wheel — mind its worn arrows.", now, "chime");
  } else {
    S.wrongAttempts += 1;
    S.keypadEntry = "";
    say("A flat buzz. Wrong digits — the lamp lit the buoys in a definite order.", now, "buzz");
  }
}

export function clearKeypad(now) {
  S.keypadEntry = "";
  say("Keypad cleared.", now, "dial");
}

export function turnHatchWheel(direction, now) {
  if (!S.keypadUnlocked) {
    S.wrongAttempts += 1;
    say("The wheel will not budge while the keypad bolts hold the hatch.", now, "clunk");
    return;
  }
  S.wheelAngle += direction === "right" ? Math.PI / 3 : -Math.PI / 3;
  if (direction === WHEEL_SEQUENCE[S.wheelProgress]) {
    S.wheelProgress += 1;
    if (S.wheelProgress >= WHEEL_SEQUENCE.length) {
      S.escaped = true;
      S.finishedElapsedMs = elapsedMs(now);
      S.view = "room";
      say("Right, right, left — the hatch sighs open onto dawn and falling tide. You are out!", now, "fanfare");
    } else {
      say(`The wheel groans ${direction}. ${S.wheelProgress} of 3 turns seated.`, now, "clunk");
    }
    return;
  }
  S.wrongAttempts += 1;
  S.wheelProgress = 0;
  say("A grinding protest — the sequence resets. Read the arrows worn into the rim.", now, "buzz");
}

// --- Hints: only once the room has stalled, or on demand with a cooldown --

export function requestHint(now) {
  if (now < S.hintReadyAt && !S.frozenForShot) {
    say("The lamp-keeper's patience: hints need a breath between them.", now, "clunk");
    return;
  }
  S.hintReadyAt = now + 20000;
  S.hintsUsed += 1;
  let hint;
  if (!S.drawerOpen) hint = "Hint: the chart's red circles mark wave, then moon, then shell. Set the drawer dials so.";
  else if (!S.crankFitted) hint = "Hint: the crank from the drawer fits the signal lamp's square socket. Click the lamp.";
  else if (!S.lampLit) hint = "Hint: click the lamp again to wind it, and watch the buoys through the porthole.";
  else if (!S.panelOpen) hint = "Hint: the lamp glinted on the panel right of the porthole. The brass key opens it.";
  else if (!S.fuseInstalled) hint = "Hint: click the fuse box above that panel to seat the fuse.";
  else if (!S.keypadUnlocked) hint = "Hint: the buoys lit 7, then 3, then 9. Key those into the hatch keypad.";
  else hint = "Hint: the rim arrows read clockwise, clockwise, counter-clockwise.";
  say(hint, now, "chime");
}

export function hintIsUrgent(now) {
  return !S.escaped && now - S.lastProgressAt > 60000 && now >= S.hintReadyAt;
}

export function escapeRating() {
  const minutes = S.finishedElapsedMs / 60000;
  if (S.hintsUsed === 0 && minutes < 4) return "Keeper of the First Light ★★★";
  if (S.hintsUsed <= 2 && minutes < 7) return "Steady Hand of the Harbour ★★";
  return "Wet Boots, Warm Heart ★";
}

// --- Deterministic staged states for the maker's screenshots --------------

export function stageForScreenshot(shot) {
  resetGame(0);
  S.frozenForShot = true;
  if (shot === 1) {
    // Cover: whole room, drawer just opened, chart in plain sight.
    S.drawerOpen = true;
    S.dials = [...DIAL_ANSWER];
    S.inventory = ["crank", "key", "note"];
    S.frozenElapsedMs = 95 * 1000;
    S.toastText = "The drawer gives up a crank, a brass key and a note. The lamp is next.";
  } else if (shot === 2) {
    // Drawer dial closeup, chart strip above, correct symbols seated.
    S.view = "drawer";
    S.dials = [...DIAL_ANSWER];
    S.frozenElapsedMs = 70 * 1000;
    S.toastText = "Wave, moon, shell — the chart's red circles, in order. Pull the handle.";
  } else if (shot === 3) {
    // Lamp lit, buoys numbered, fuse seated, keypad awake.
    S.drawerOpen = true;
    S.dials = [...DIAL_ANSWER];
    S.inventory = ["crank", "key", "note"];
    S.crankFitted = true;
    S.lampLit = true;
    S.lampWoundAt = 0;
    S.codeKnown = true;
    S.panelOpen = true;
    S.fuseInstalled = true;
    S.frozenElapsedMs = 4 * 60 * 1000 + 20 * 1000;
    S.toastText = "Buoys 7 · 3 · 9, fuse seated, keypad awake. The hatch is the last lock.";
  } else if (shot === 4) {
    // Hatch open at dawn, ending card up.
    S.drawerOpen = true;
    S.dials = [...DIAL_ANSWER];
    S.inventory = ["crank", "key", "note"];
    S.crankFitted = true;
    S.lampLit = true;
    S.codeKnown = true;
    S.panelOpen = true;
    S.fuseInstalled = true;
    S.keypadEntry = "739";
    S.keypadUnlocked = true;
    S.wheelProgress = 3;
    S.wheelAngle = Math.PI / 3;
    S.escaped = true;
    S.finishedElapsedMs = 5 * 60 * 1000 + 41 * 1000;
    S.frozenElapsedMs = S.finishedElapsedMs;
    S.toastText = "Right, right, left — the hatch sighs open onto dawn. You are out!";
  }
  S.toastUntil = Number.POSITIVE_INFINITY;
  S.lastProgressAt = 0;
}
