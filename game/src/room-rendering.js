// room-rendering.js — one room in a single frame, drawn fresh every tick:
// riveted iron, a porthole full of weather, the chart in plain sight,
// the lamp, the drawer, the fuse box and the hatch that wants out.

import { S, ITEM_CATALOGUE, lockStates, objectiveText, tideFraction, elapsedMs, hintIsUrgent, escapeRating, BUOY_DIGITS } from "./state-and-puzzles.js";

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const ROOM_LAYOUT = {
  chart: { x: 44, y: 118, w: 200, h: 246 },
  drawer: { x: 44, y: 398, w: 306, h: 202 },
  porthole: { x: 316, y: 126, w: 264, h: 264 },
  lamp: { x: 596, y: 196, w: 196, h: 252 },
  fuseBox: { x: 824, y: 122, w: 112, h: 146 },
  panel: { x: 824, y: 302, w: 112, h: 128 },
  hatch: { x: 972, y: 104, w: 264, h: 496 },
  hintButton: { x: 838, y: 10, w: 92, h: 38 },
  restartButton: { x: 940, y: 10, w: 92, h: 38 },
  inventoryBar: { x: 0, y: 624, w: 1280, h: 96 },
};

const INK = "#e8dcc0";
const BRASS = "#c9a24d";
const BRASS_DARK = "#8a6c2a";

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function rivet(ctx, x, y, r = 4) {
  const g = ctx.createRadialGradient(x - 1, y - 1, 0.5, x, y, r + 1);
  g.addColorStop(0, "#d8e4e2");
  g.addColorStop(0.55, "#7d939a");
  g.addColorStop(1, "#33474f");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function brassPlate(ctx, x, y, text) {
  ctx.font = "bold 14px Georgia, serif";
  const w = ctx.measureText(text).width + 22;
  const g = ctx.createLinearGradient(x, y, x, y + 24);
  g.addColorStop(0, "#e3c476");
  g.addColorStop(0.5, BRASS);
  g.addColorStop(1, BRASS_DARK);
  ctx.fillStyle = g;
  roundedRect(ctx, x - w / 2, y, w, 24, 5);
  ctx.fill();
  ctx.strokeStyle = "rgba(60,40,8,0.65)";
  ctx.stroke();
  ctx.fillStyle = "#2e2005";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, x, y + 13);
}

// The six dial symbols, drawn as simple engraved glyphs.
export function drawSymbolGlyph(ctx, id, x, y, size, color) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = Math.max(2, size * 0.09);
  ctx.lineCap = "round";
  const s = size / 2;
  if (id === "wave") {
    for (const dy of [-s * 0.45, s * 0.25]) {
      ctx.beginPath();
      for (let i = 0; i <= 24; i += 1) {
        const px = x - s + (i / 24) * size;
        const py = y + dy + Math.sin((i / 24) * Math.PI * 2.4) * s * 0.28;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  } else if (id === "moon") {
    ctx.beginPath();
    ctx.arc(x, y, s * 0.85, Math.PI * 0.32, Math.PI * 1.68);
    ctx.arc(x + s * 0.55, y, s * 0.68, Math.PI * 1.55, Math.PI * 0.45, true);
    ctx.closePath();
    ctx.fill();
  } else if (id === "shell") {
    ctx.beginPath();
    ctx.arc(x, y + s * 0.55, s * 0.95, Math.PI, 0);
    ctx.closePath();
    ctx.stroke();
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath();
      ctx.moveTo(x, y + s * 0.55);
      ctx.lineTo(x + Math.sin(i * 0.42) * s * 0.95, y + s * 0.55 - Math.cos(i * 0.42) * s * 0.95);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - s * 0.5, y + s * 0.8);
    ctx.lineTo(x + s * 0.5, y + s * 0.8);
    ctx.stroke();
  } else if (id === "anchor") {
    ctx.beginPath();
    ctx.arc(x, y - s * 0.72, s * 0.24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x, y - s * 0.48);
    ctx.lineTo(x, y + s * 0.75);
    ctx.moveTo(x - s * 0.55, y - s * 0.18);
    ctx.lineTo(x + s * 0.55, y - s * 0.18);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, y + s * 0.05, s * 0.72, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + dir * s * 0.7, y + s * 0.32);
      ctx.lineTo(x + dir * s * 0.42, y + s * 0.3);
      ctx.lineTo(x + dir * s * 0.66, y + s * 0.62);
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === "star") {
    ctx.beginPath();
    for (let i = 0; i < 10; i += 1) {
      const r = i % 2 === 0 ? s * 0.95 : s * 0.42;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  } else if (id === "gull") {
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.arc(x + dir * s * 0.52, y + s * 0.1, s * 0.55, Math.PI * 1.08, Math.PI * 1.92);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(x, y + s * 0.32, s * 0.14, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawItemIcon(ctx, id, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 2;
  ctx.lineCap = "round";
  if (id === "crank") {
    ctx.strokeStyle = "#c7d2d4";
    ctx.lineWidth = size * 0.13;
    ctx.beginPath();
    ctx.moveTo(-s * 0.8, s * 0.55);
    ctx.lineTo(s * 0.1, s * 0.55);
    ctx.lineTo(s * 0.1, -s * 0.35);
    ctx.lineTo(s * 0.8, -s * 0.35);
    ctx.stroke();
    ctx.strokeStyle = "#8a5a33";
    ctx.lineWidth = size * 0.2;
    ctx.beginPath();
    ctx.moveTo(s * 0.45, -s * 0.35);
    ctx.lineTo(s * 0.85, -s * 0.35);
    ctx.stroke();
  } else if (id === "key") {
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = size * 0.12;
    ctx.beginPath();
    ctx.arc(-s * 0.45, 0, s * 0.42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-s * 0.05, 0);
    ctx.lineTo(s * 0.85, 0);
    ctx.moveTo(s * 0.55, 0);
    ctx.lineTo(s * 0.55, s * 0.45);
    ctx.moveTo(s * 0.85, 0);
    ctx.lineTo(s * 0.85, s * 0.6);
    ctx.stroke();
  } else if (id === "note") {
    ctx.fillStyle = "#efe3c2";
    roundedRect(ctx, -s * 0.62, -s * 0.85, size * 0.62, size * 0.85, 3);
    ctx.fill();
    ctx.strokeStyle = "#9a865c";
    ctx.lineWidth = 2;
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.moveTo(-s * 0.42, -s * 0.45 + i * s * 0.34);
      ctx.lineTo(s * 0.42, -s * 0.45 + i * s * 0.34);
      ctx.stroke();
    }
  } else if (id === "fuse") {
    ctx.fillStyle = "#e8e2d2";
    roundedRect(ctx, -s * 0.34, -s * 0.8, size * 0.34, size * 0.8, 6);
    ctx.fill();
    ctx.fillStyle = BRASS;
    ctx.fillRect(-s * 0.34, -s * 0.8, size * 0.34, size * 0.14);
    ctx.fillRect(-s * 0.34, s * 0.52, size * 0.34, size * 0.14);
    ctx.strokeStyle = "#b3392e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, -s * 0.5);
    ctx.lineTo(0, s * 0.5);
    ctx.stroke();
  }
  ctx.restore();
}

function drawIronWalls(ctx, t) {
  const wall = ctx.createLinearGradient(0, 58, 0, 624);
  wall.addColorStop(0, "#2b4a52");
  wall.addColorStop(0.55, "#1d363f");
  wall.addColorStop(1, "#12242c");
  ctx.fillStyle = wall;
  ctx.fillRect(0, 58, VIEW_W, 566);
  // Plate seams and rivets.
  ctx.strokeStyle = "rgba(8,20,26,0.55)";
  ctx.lineWidth = 2;
  for (let x = 160; x < VIEW_W; x += 160) {
    ctx.beginPath(); ctx.moveTo(x, 58); ctx.lineTo(x, 540); ctx.stroke();
  }
  for (const y of [210, 372]) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke();
  }
  for (let x = 24; x < VIEW_W; x += 80) {
    rivet(ctx, x, 76, 3.5);
    rivet(ctx, x, 526, 3.5);
  }
  // Verdigris streaks under the seams.
  for (let i = 0; i < 14; i += 1) {
    const x = 40 + i * 92 + Math.sin(i * 7.3) * 18;
    const g = ctx.createLinearGradient(0, 210, 0, 372);
    g.addColorStop(0, "rgba(88,168,150,0.20)");
    g.addColorStop(1, "rgba(88,168,150,0)");
    ctx.fillStyle = g;
    ctx.fillRect(x, 212, 9, 150);
  }
  // Floor: wet iron grating with a sheen.
  const floor = ctx.createLinearGradient(0, 540, 0, 624);
  floor.addColorStop(0, "#24343a");
  floor.addColorStop(1, "#0c171c");
  ctx.fillStyle = floor;
  ctx.fillRect(0, 540, VIEW_W, 84);
  ctx.strokeStyle = "rgba(160,190,195,0.16)";
  ctx.lineWidth = 2;
  for (let x = 10; x < VIEW_W; x += 46) {
    ctx.beginPath(); ctx.moveTo(x, 544); ctx.lineTo(x - 18, 620); ctx.stroke();
  }
  ctx.fillStyle = "rgba(120,200,210,0.07)";
  ctx.beginPath();
  ctx.ellipse(640, 592, 420, 22, 0, 0, Math.PI * 2);
  ctx.fill();
  // Overhead pipe run.
  ctx.strokeStyle = "#3d5a61";
  ctx.lineWidth = 16;
  ctx.beginPath(); ctx.moveTo(0, 96); ctx.lineTo(972, 96); ctx.stroke();
  ctx.strokeStyle = "rgba(220,240,240,0.20)";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 91); ctx.lineTo(972, 91); ctx.stroke();
  for (const x of [220, 540, 880]) {
    ctx.fillStyle = "#2c454d";
    ctx.fillRect(x, 84, 18, 24);
  }
  // Hanging bulb, swaying a breath.
  const sway = Math.sin(t * 0.9) * 5;
  ctx.strokeStyle = "#101c21";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(694, 58); ctx.lineTo(694 + sway, 118); ctx.stroke();
  const glow = ctx.createRadialGradient(694 + sway, 132, 2, 694 + sway, 132, 150);
  glow.addColorStop(0, "rgba(255,214,140,0.5)");
  glow.addColorStop(1, "rgba(255,214,140,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(544 + sway, 58, 300, 230);
  ctx.fillStyle = "#ffd98c";
  ctx.beginPath(); ctx.arc(694 + sway, 132, 11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#5a4632";
  ctx.fillRect(687 + sway, 112, 14, 10);
}

function drawPortholeSea(ctx, t, now) {
  const cx = 448;
  const cy = 258;
  const r = 118;
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();
  const dawn = S.escaped;
  const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  if (dawn) {
    sky.addColorStop(0, "#f7c873");
    sky.addColorStop(0.55, "#e88a5a");
    sky.addColorStop(1, "#7fb2b5");
  } else {
    sky.addColorStop(0, "#0a2436");
    sky.addColorStop(0.55, "#123a4d");
    sky.addColorStop(1, "#1b5560");
  }
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  // Moon (or the risen sun) behind rain.
  ctx.fillStyle = dawn ? "#fff3c4" : "#e9e4c8";
  ctx.beginPath();
  ctx.arc(cx + 58, cy - 66, dawn ? 26 : 19, 0, Math.PI * 2);
  ctx.fill();
  if (!dawn) {
    ctx.fillStyle = "rgba(10,36,54,0.85)";
    ctx.beginPath(); ctx.arc(cx + 68, cy - 72, 16, 0, Math.PI * 2); ctx.fill();
  }
  // The sea itself, climbing with the tide.
  const waterline = cy + 74 - tideFraction(now) * 96 + Math.sin(t * 1.4) * 3;
  const sea = ctx.createLinearGradient(0, waterline, 0, cy + r);
  sea.addColorStop(0, dawn ? "#4d969e" : "#1e6a72");
  sea.addColorStop(1, dawn ? "#2a6a78" : "#0b3542");
  ctx.fillStyle = sea;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy + r);
  for (let i = 0; i <= 32; i += 1) {
    const x = cx - r + (i / 32) * r * 2;
    const y = waterline + Math.sin(i * 0.9 + t * 2.6) * 5;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(cx + r, cy + r);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = "rgba(230,250,248,0.65)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i <= 32; i += 1) {
    const x = cx - r + (i / 32) * r * 2;
    const y = waterline + Math.sin(i * 0.9 + t * 2.6) * 5;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  // Harbour buoys: silhouettes until the lamp numbers them.
  const buoyXs = [cx - 72, cx, cx + 72];
  buoyXs.forEach((bx, i) => {
    const bob = Math.sin(t * 1.8 + i * 2.1) * 4;
    const by = waterline + 16 + bob;
    const lit = S.lampLit;
    ctx.fillStyle = lit ? "#c8402f" : "#17323c";
    ctx.beginPath();
    ctx.moveTo(bx - 17, by + 20);
    ctx.lineTo(bx, by - 26);
    ctx.lineTo(bx + 17, by + 20);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = lit ? "#f2e3c2" : "#24444e";
    ctx.fillRect(bx - 12, by - 2, 24, 9);
    if (lit) {
      const pulse = 0.65 + 0.35 * Math.sin(t * 3 - i * 1.4);
      const halo = ctx.createRadialGradient(bx, by - 30, 1, bx, by - 30, 34);
      halo.addColorStop(0, `rgba(255,220,140,${0.75 * pulse})`);
      halo.addColorStop(1, "rgba(255,220,140,0)");
      ctx.fillStyle = halo;
      ctx.fillRect(bx - 36, by - 66, 72, 72);
      ctx.fillStyle = "#ffe9a8";
      ctx.beginPath(); ctx.arc(bx, by - 30, 5, 0, Math.PI * 2); ctx.fill();
      ctx.font = "bold 30px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "#fff6da";
      ctx.strokeStyle = "rgba(40,16,4,0.8)";
      ctx.lineWidth = 4;
      ctx.strokeText(String(BUOY_DIGITS[i]), bx, by + 34);
      ctx.fillText(String(BUOY_DIGITS[i]), bx, by + 34);
    }
  });
  // Rain, slanting.
  if (!dawn) {
    ctx.strokeStyle = "rgba(190,225,235,0.4)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 46; i += 1) {
      const rx = cx - r + ((i * 53 + t * 130) % (r * 2));
      const ry = cy - r + ((i * 97 + t * 340) % (r * 2));
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 14);
    }
    ctx.stroke();
  }
  ctx.restore();
  // Brass rim, bolts, glass sheen.
  const rim = ctx.createLinearGradient(cx - r, cy - r, cx + r, cy + r);
  rim.addColorStop(0, "#e0c078");
  rim.addColorStop(0.5, BRASS_DARK);
  rim.addColorStop(1, "#e8cd8a");
  ctx.strokeStyle = rim;
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(30,20,6,0.6)";
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(cx, cy, r + 17, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r - 1, 0, Math.PI * 2); ctx.stroke();
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * Math.PI * 2 + 0.31;
    rivet(ctx, cx + Math.cos(a) * (r + 8), cy + Math.sin(a) * (r + 8), 5);
  }
  ctx.fillStyle = "rgba(220,245,250,0.10)";
  ctx.beginPath();
  ctx.ellipse(cx - 44, cy - 58, 58, 26, -0.6, 0, Math.PI * 2);
  ctx.fill();
  brassPlate(ctx, cx, cy + r + 26, "PORTHOLE · THE TIDE");
}

function drawTideChart(ctx) {
  const { x, y, w, h } = ROOM_LAYOUT.chart;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-0.015);
  ctx.translate(-w / 2, -h / 2);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  roundedRect(ctx, 5, 7, w, h, 4); ctx.fill();
  const paper = ctx.createLinearGradient(0, 0, 0, h);
  paper.addColorStop(0, "#f4e8c8");
  paper.addColorStop(1, "#e2d0a4");
  ctx.fillStyle = paper;
  roundedRect(ctx, 0, 0, w, h, 4); ctx.fill();
  ctx.strokeStyle = "#a68d58";
  ctx.stroke();
  ctx.fillStyle = "#43351a";
  ctx.textAlign = "center";
  ctx.font = "bold 19px Georgia, serif";
  ctx.fillText("TIDE CHART", w / 2, 30);
  ctx.font = "italic 13px Georgia, serif";
  ctx.fillText("high water marks", w / 2, 50);
  // Three rows: the circled marks are the clue, in plain sight.
  const rows = [
    { symbol: "wave", text: "first flood" },
    { symbol: "moon", text: "moon tide" },
    { symbol: "shell", text: "shell line" },
  ];
  rows.forEach((row, i) => {
    const ry = 92 + i * 52;
    drawSymbolGlyph(ctx, row.symbol, 48, ry - 6, 40, "#274b57");
    ctx.fillStyle = "#43351a";
    ctx.font = "16px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(row.text, 82, ry);
    ctx.strokeStyle = "#b3392e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(48, ry - 6, 30, 24, -0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#b3392e";
    ctx.font = "bold 16px Georgia, serif";
    ctx.fillText(String(i + 1), 168, ry);
  });
  ctx.fillStyle = "#6b5836";
  ctx.font = "italic 12.5px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("circled in red, top to bottom", w / 2, h - 14);
  for (const px of [14, w - 14]) {
    ctx.fillStyle = "#b3392e";
    ctx.beginPath(); ctx.arc(px, 12, 5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  brassPlate(ctx, x + w / 2, y + h + 8, "CLUE IN PLAIN SIGHT");
}

function drawDrawerUnit(ctx, t) {
  const { x, y, w, h } = ROOM_LAYOUT.drawer;
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, "#5d4630");
  body.addColorStop(0.5, "#46331f");
  body.addColorStop(1, "#2e2012");
  ctx.fillStyle = body;
  roundedRect(ctx, x, y, w, h, 8); ctx.fill();
  ctx.strokeStyle = "#191007";
  ctx.lineWidth = 3; ctx.stroke();
  ctx.strokeStyle = "rgba(230,200,150,0.14)";
  ctx.lineWidth = 2;
  for (let i = 1; i < 5; i += 1) {
    ctx.beginPath();
    ctx.moveTo(x + 10, y + i * 12);
    ctx.lineTo(x + w - 10, y + i * 12 + Math.sin(i * 3) * 2);
    ctx.stroke();
  }
  // The locked drawer face with its three symbol dials.
  const faceY = y + 26;
  const slide = S.drawerOpen ? 26 : 0;
  ctx.fillStyle = "#6d543a";
  roundedRect(ctx, x + 18, faceY + slide, w - 36, 104, 6); ctx.fill();
  ctx.strokeStyle = BRASS_DARK;
  ctx.lineWidth = 3; ctx.stroke();
  if (S.drawerOpen) {
    ctx.fillStyle = "#17100a";
    roundedRect(ctx, x + 26, faceY + 6, w - 52, 30, 4); ctx.fill();
    ctx.fillStyle = "#cbb98a";
    ctx.font = "italic 13px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("crank · key · note — taken", x + w / 2, faceY + 22);
  }
  const dialIds = ["wave", "moon", "shell", "anchor", "star", "gull"];
  S.dials.forEach((dial, i) => {
    const dx = x + 72 + i * 82;
    const dy = faceY + 52 + slide;
    const dialGrad = ctx.createRadialGradient(dx - 8, dy - 8, 4, dx, dy, 34);
    dialGrad.addColorStop(0, "#f0d48c");
    dialGrad.addColorStop(0.65, BRASS);
    dialGrad.addColorStop(1, BRASS_DARK);
    ctx.fillStyle = dialGrad;
    ctx.beginPath(); ctx.arc(dx, dy, 32, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#3a2a08";
    ctx.lineWidth = 2.5; ctx.stroke();
    for (let k = 0; k < 12; k += 1) {
      const a = (k / 12) * Math.PI * 2;
      ctx.strokeStyle = "rgba(58,42,8,0.7)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(dx + Math.cos(a) * 27, dy + Math.sin(a) * 27);
      ctx.lineTo(dx + Math.cos(a) * 31, dy + Math.sin(a) * 31);
      ctx.stroke();
    }
    drawSymbolGlyph(ctx, dialIds[dial], dx, dy, 36, "#2e2005");
    ctx.fillStyle = "#b3392e";
    ctx.beginPath();
    ctx.moveTo(dx - 6, dy - 40);
    ctx.lineTo(dx + 6, dy - 40);
    ctx.lineTo(dx, dy - 31);
    ctx.closePath(); ctx.fill();
  });
  // Handle and the plain drawers below.
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(x + w / 2, faceY + 96 + slide, 26, Math.PI * 0.08, Math.PI * 0.92);
  ctx.stroke();
  for (const dy of [148, 182]) {
    ctx.fillStyle = "#513d28";
    roundedRect(ctx, x + 18, y + dy - 16, w - 36, 30, 4); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.5)";
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = BRASS_DARK;
    ctx.beginPath(); ctx.arc(x + w / 2, y + dy - 1, 5, 0, Math.PI * 2); ctx.fill();
  }
  brassPlate(ctx, x + w / 2, y + h + 6, S.drawerOpen ? "DRAWER · OPEN ✓" : "BRASS DRAWER · 3 DIALS");
}

function drawSignalLamp(ctx, t) {
  const cx = 694;
  // Desk.
  ctx.fillStyle = "#3d2c1c";
  ctx.fillRect(584, 452, 224, 16);
  ctx.fillRect(598, 468, 14, 132);
  ctx.fillRect(782, 468, 14, 132);
  ctx.fillStyle = "#2c1f12";
  ctx.fillRect(584, 468, 224, 8);
  // Logbook and mug on the desk.
  ctx.fillStyle = "#7a3b2e";
  roundedRect(ctx, 600, 434, 58, 18, 3); ctx.fill();
  ctx.fillStyle = "#efe3c2";
  ctx.fillRect(604, 437, 50, 4);
  ctx.fillStyle = "#2e6a72";
  roundedRect(ctx, 756, 428, 26, 24, 4); ctx.fill();
  ctx.strokeStyle = "#2e6a72";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(788, 440, 8, -1.2, 1.2); ctx.stroke();
  // Tripod and lamp drum aimed at the porthole.
  ctx.strokeStyle = "#22303a";
  ctx.lineWidth = 9;
  ctx.lineCap = "round";
  for (const foot of [622, 694, 766]) {
    ctx.beginPath(); ctx.moveTo(cx, 372); ctx.lineTo(foot, 452); ctx.stroke();
  }
  ctx.fillStyle = "#22303a";
  ctx.fillRect(cx - 8, 340, 16, 40);
  const drum = ctx.createLinearGradient(cx - 62, 250, cx + 62, 350);
  drum.addColorStop(0, "#47626e");
  drum.addColorStop(0.5, "#2c454f");
  drum.addColorStop(1, "#182b33");
  ctx.fillStyle = drum;
  roundedRect(ctx, cx - 58, 252, 116, 98, 14); ctx.fill();
  ctx.strokeStyle = BRASS_DARK;
  ctx.lineWidth = 3; ctx.stroke();
  // Cooling ribs and a carry handle, so the drum reads as a lamp.
  ctx.strokeStyle = "rgba(10,24,30,0.55)";
  ctx.lineWidth = 5;
  for (const ribX of [cx - 28, cx - 4, cx + 20, cx + 42]) {
    ctx.beginPath(); ctx.moveTo(ribX, 258); ctx.lineTo(ribX, 344); ctx.stroke();
  }
  ctx.strokeStyle = "rgba(220,240,240,0.18)";
  ctx.lineWidth = 2;
  for (const ribX of [cx - 24, cx, cx + 24, cx + 46]) {
    ctx.beginPath(); ctx.moveTo(ribX, 258); ctx.lineTo(ribX, 344); ctx.stroke();
  }
  ctx.strokeStyle = "#22303a";
  ctx.lineWidth = 7;
  ctx.beginPath(); ctx.arc(cx, 252, 30, Math.PI, 0); ctx.stroke();
  // Lens facing the porthole (left).
  const lensGlow = S.lampLit ? 0.95 : 0.25;
  const lens = ctx.createRadialGradient(cx - 58, 301, 2, cx - 58, 301, 44);
  lens.addColorStop(0, `rgba(255,240,190,${lensGlow})`);
  lens.addColorStop(0.55, `rgba(255,196,92,${lensGlow * 0.75})`);
  lens.addColorStop(1, "rgba(120,80,30,0.15)");
  ctx.fillStyle = lens;
  ctx.beginPath();
  ctx.ellipse(cx - 58, 301, 17, 42, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(cx - 58, 301, 17, 42, 0, 0, Math.PI * 2);
  ctx.stroke();
  // Beam sweeping to the porthole once lit.
  if (S.lampLit) {
    const sweep = Math.sin(t * 1.15) * 46;
    const beam = ctx.createLinearGradient(cx - 70, 301, 448, 258 + sweep);
    beam.addColorStop(0, "rgba(255,226,150,0.5)");
    beam.addColorStop(1, "rgba(255,226,150,0.05)");
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(cx - 70, 272);
    ctx.lineTo(448, 196 + sweep);
    ctx.lineTo(448, 322 + sweep);
    ctx.lineTo(cx - 70, 330);
    ctx.closePath();
    ctx.fill();
  }
  // Crank socket / fitted crank on the drum's right cheek.
  ctx.fillStyle = "#101c21";
  ctx.beginPath(); ctx.arc(cx + 62, 316, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3; ctx.stroke();
  if (S.crankFitted) {
    const a = S.lampLit ? t * 1.6 : 0.7;
    const hx = cx + 62 + Math.cos(a) * 34;
    const hy = 316 + Math.sin(a) * 34;
    ctx.strokeStyle = "#c7d2d4";
    ctx.lineWidth = 8;
    ctx.beginPath(); ctx.moveTo(cx + 62, 316); ctx.lineTo(hx, hy); ctx.stroke();
    ctx.strokeStyle = "#8a5a33";
    ctx.lineWidth = 11;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + 20, hy); ctx.stroke();
  } else {
    ctx.fillStyle = INK;
    ctx.font = "italic 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("crank socket empty", cx + 44, 356);
  }
  brassPlate(ctx, cx, 466, S.lampLit ? "SIGNAL LAMP · LIT ✓" : "SIGNAL LAMP");
}

function drawFuseBoxAndPanel(ctx, t) {
  const fb = ROOM_LAYOUT.fuseBox;
  const box = ctx.createLinearGradient(fb.x, fb.y, fb.x, fb.y + fb.h);
  box.addColorStop(0, "#4a5d54");
  box.addColorStop(1, "#26352e");
  ctx.fillStyle = box;
  roundedRect(ctx, fb.x, fb.y, fb.w, fb.h, 8); ctx.fill();
  ctx.strokeStyle = "#101a15";
  ctx.lineWidth = 3; ctx.stroke();
  for (const [rx, ry] of [[fb.x + 12, fb.y + 12], [fb.x + fb.w - 12, fb.y + 12], [fb.x + 12, fb.y + fb.h - 12], [fb.x + fb.w - 12, fb.y + fb.h - 12]]) {
    rivet(ctx, rx, ry, 4);
  }
  // Two fuse slots: one always live, one waiting for yours.
  for (let i = 0; i < 2; i += 1) {
    const sx = fb.x + 32 + i * 48;
    ctx.fillStyle = "#141f1a";
    roundedRect(ctx, sx - 15, fb.y + 34, 30, 72, 6); ctx.fill();
    const filled = i === 0 || S.fuseInstalled;
    if (filled) {
      drawItemIcon(ctx, "fuse", sx, fb.y + 70, 62);
      if (i === 1) {
        const pulse = 0.5 + 0.5 * Math.sin(t * 4);
        ctx.fillStyle = `rgba(140,255,170,${0.5 + pulse * 0.5})`;
        ctx.beginPath(); ctx.arc(sx, fb.y + 122, 5, 0, Math.PI * 2); ctx.fill();
      }
    } else {
      ctx.strokeStyle = "rgba(232,220,192,0.5)";
      ctx.setLineDash([4, 4]);
      roundedRect(ctx, sx - 10, fb.y + 42, 20, 56, 5); ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = "#e8b4a0";
      ctx.font = "bold 13px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("EMPTY", sx, fb.y + 124);
    }
  }
  ctx.fillStyle = INK;
  ctx.font = "bold 14px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("FUSE BOX", fb.x + fb.w / 2, fb.y + 22);
  brassPlate(ctx, fb.x + fb.w / 2, fb.y + fb.h + 6, S.fuseInstalled ? "POWER ✓" : "NO POWER");

  const p = ROOM_LAYOUT.panel;
  ctx.fillStyle = S.panelOpen ? "#0e1a20" : "#33505a";
  roundedRect(ctx, p.x, p.y, p.w, p.h, 8); ctx.fill();
  ctx.strokeStyle = "#101c21";
  ctx.lineWidth = 3; ctx.stroke();
  if (S.panelOpen) {
    // The panel door hangs open on its left hinge, seen edge-on.
    ctx.fillStyle = "#3d5f6a";
    ctx.beginPath();
    ctx.moveTo(p.x, p.y + 4);
    ctx.lineTo(p.x - 30, p.y + 22);
    ctx.lineTo(p.x - 30, p.y + p.h - 6);
    ctx.lineTo(p.x, p.y + p.h - 4);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#101c21";
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = BRASS;
    ctx.beginPath(); ctx.arc(p.x - 16, p.y + p.h / 2, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#9fb8ad";
    ctx.font = "italic 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText("fuse taken", p.x + p.w / 2, p.y + p.h / 2);
  } else {
    for (const [rx, ry] of [[p.x + 12, p.y + 12], [p.x + p.w - 12, p.y + 12], [p.x + 12, p.y + p.h - 12], [p.x + p.w - 12, p.y + p.h - 12]]) {
      rivet(ctx, rx, ry, 4.5);
    }
    ctx.fillStyle = BRASS;
    ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + 52, 13, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#2e2005";
    ctx.beginPath(); ctx.arc(p.x + p.w / 2, p.y + 49, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(p.x + p.w / 2 - 2.5, p.y + 49, 5, 11);
    ctx.font = "bold 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = INK;
    ctx.fillText("PANEL", p.x + p.w / 2, p.y + 92);
    if (S.lampLit) {
      const glint = 0.45 + 0.4 * Math.sin(t * 5);
      ctx.strokeStyle = `rgba(255,226,150,${glint})`;
      ctx.lineWidth = 3;
      roundedRect(ctx, p.x + 3, p.y + 3, p.w - 6, p.h - 6, 7); ctx.stroke();
    }
  }
  brassPlate(ctx, p.x + p.w / 2, p.y + p.h + 6, S.panelOpen ? "PANEL · OPEN ✓" : "LOCKED PANEL");
}

function drawHatchDoor(ctx, t) {
  const h = ROOM_LAYOUT.hatch;
  const cx = h.x + h.w / 2;
  // Doorway darkness / dawn behind an opened hatch.
  if (S.escaped) {
    const dawn = ctx.createLinearGradient(h.x, h.y, h.x, h.y + h.h);
    dawn.addColorStop(0, "#ffe9b0");
    dawn.addColorStop(0.55, "#f2a65e");
    dawn.addColorStop(1, "#5e8f96");
    ctx.fillStyle = dawn;
    roundedRect(ctx, h.x + 14, h.y + 10, h.w - 28, h.h - 20, 90); ctx.fill();
    ctx.fillStyle = "rgba(255,246,210,0.85)";
    ctx.beginPath(); ctx.arc(cx, h.y + 150, 44, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "rgba(70,90,90,0.8)";
    ctx.lineWidth = 3;
    for (const [gx, gy] of [[cx - 70, h.y + 110], [cx + 56, h.y + 84], [cx + 20, h.y + 200]]) {
      drawSymbolGlyph(ctx, "gull", gx, gy, 34, "rgba(60,70,80,0.85)");
    }
    // Light spilling across the floor.
    ctx.fillStyle = "rgba(255,214,140,0.28)";
    ctx.beginPath();
    ctx.moveTo(h.x + 20, h.y + h.h - 14);
    ctx.lineTo(h.x + h.w - 20, h.y + h.h - 14);
    ctx.lineTo(h.x + h.w - 120, 624);
    ctx.lineTo(h.x - 190, 624);
    ctx.closePath(); ctx.fill();
    // The door itself, swung flat against the wall left of the doorway,
    // its wheel and keypad carried with it.
    const doorGrad = ctx.createLinearGradient(h.x - 64, h.y, h.x, h.y);
    doorGrad.addColorStop(0, "#223a42");
    doorGrad.addColorStop(1, "#3d5a63");
    ctx.fillStyle = doorGrad;
    ctx.beginPath();
    ctx.moveTo(h.x + 12, h.y + 26);
    ctx.lineTo(h.x - 56, h.y + 64);
    ctx.lineTo(h.x - 56, h.y + h.h - 40);
    ctx.lineTo(h.x + 12, h.y + h.h - 16);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = BRASS_DARK;
    ctx.lineWidth = 4; ctx.stroke();
    ctx.save();
    ctx.translate(h.x - 24, h.y + 216);
    ctx.scale(0.32, 1);
    ctx.strokeStyle = "#a33b2c";
    ctx.lineWidth = 15;
    ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = "#7e2b1f";
    ctx.lineWidth = 11;
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 62, Math.sin(a) * 62);
      ctx.stroke();
    }
    ctx.restore();
    ctx.fillStyle = "#14232b";
    roundedRect(ctx, h.x - 46, h.y + 372, 44, 92, 7); ctx.fill();
    ctx.strokeStyle = "#57c98a";
    ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#8fe3a8";
    ctx.font = "bold 13px 'Courier New', monospace";
    ctx.textAlign = "center";
    ctx.fillText("OPEN", h.x - 24, h.y + 396);
  } else {
    const door = ctx.createLinearGradient(h.x, h.y, h.x + h.w, h.y + h.h);
    door.addColorStop(0, "#41626d");
    door.addColorStop(0.55, "#2b4750");
    door.addColorStop(1, "#1a2f37");
    ctx.fillStyle = door;
    roundedRect(ctx, h.x + 10, h.y + 8, h.w - 20, h.h - 16, 92); ctx.fill();
    ctx.strokeStyle = BRASS_DARK;
    ctx.lineWidth = 6; ctx.stroke();
    ctx.strokeStyle = "rgba(220,240,240,0.16)";
    ctx.lineWidth = 3;
    roundedRect(ctx, h.x + 34, h.y + 34, h.w - 68, h.h - 68, 72); ctx.stroke();
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      rivet(ctx, cx + Math.cos(a) * (h.w / 2 - 24), h.y + h.h / 2 + Math.sin(a) * (h.h / 2 - 26), 5);
    }
    // Bolts that thud back once the keypad is satisfied.
    for (const side of [-1, 1]) {
      const boltX = cx + side * (h.w / 2 - 40) - (S.keypadUnlocked ? side * 16 : 0);
      ctx.fillStyle = S.keypadUnlocked ? "#7fae8e" : "#8a6c2a";
      roundedRect(ctx, boltX - 13, h.y + 196, 26, 44, 5); ctx.fill();
      roundedRect(ctx, boltX - 13, h.y + h.h - 240, 26, 44, 5); ctx.fill();
    }
  }
  // The great wheel, with direction arrows worn into its rim.
  // (Once escaped, wheel and keypad ride on the swung door, drawn above.)
  if (!S.escaped) {
  const wheelY = h.y + 216;
  ctx.save();
  ctx.translate(cx, wheelY);
  ctx.rotate(S.wheelAngle);
  ctx.strokeStyle = "#a33b2c";
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.arc(0, 0, 66, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,220,200,0.35)";
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 60, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  ctx.strokeStyle = "#7e2b1f";
  ctx.lineWidth = 11;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 66, Math.sin(a) * 66);
    ctx.stroke();
    ctx.fillStyle = "#a33b2c";
    ctx.beginPath(); ctx.arc(Math.cos(a) * 78, Math.sin(a) * 78, 10, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = BRASS;
  ctx.beginPath(); ctx.arc(0, 0, 17, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Worn arrows on the rim plate: clockwise, clockwise, counter-clockwise.
  ctx.fillStyle = "rgba(14,26,32,0.82)";
  roundedRect(ctx, cx - 76, wheelY + 96, 152, 34, 8); ctx.fill();
  ctx.strokeStyle = BRASS_DARK;
  ctx.lineWidth = 2; ctx.stroke();
  ctx.font = "bold 24px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const arrows = ["⟳", "⟳", "⟲"];
  arrows.forEach((arrow, i) => {
    ctx.fillStyle = i < S.wheelProgress ? "#8fe3a8" : "#e8dcc0";
    ctx.fillText(arrow, cx - 44 + i * 44, wheelY + 114);
  });
  // Keypad beside the wheel plate.
  const kx = cx - 52;
  const ky = h.y + 372;
  ctx.fillStyle = "#14232b";
  roundedRect(ctx, kx, ky, 104, 92, 9); ctx.fill();
  ctx.strokeStyle = S.fuseInstalled ? "#57c98a" : "#43565e";
  ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = S.fuseInstalled ? "#0d2b1c" : "#0a1418";
  roundedRect(ctx, kx + 10, ky + 9, 84, 26, 4); ctx.fill();
  ctx.font = "bold 20px 'Courier New', monospace";
  ctx.fillStyle = S.fuseInstalled ? "#8fe3a8" : "#54666c";
  const shown = S.keypadUnlocked ? "OPEN" : (S.keypadEntry + "···").slice(0, 3);
  ctx.fillText(S.fuseInstalled ? shown : "— — —", cx, ky + 23);
  for (let row = 0; row < 3; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      const bx = kx + 18 + col * 34;
      const by = ky + 48 + row * 15;
      ctx.fillStyle = S.fuseInstalled ? "#2c4a55" : "#1d2f37";
      ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  }
  brassPlate(ctx, cx, h.y + h.h + 4, S.escaped ? "HATCH · OPEN ✓" : "HATCH · KEYPAD + WHEEL");
}

function drawCratesAndRope(ctx) {
  ctx.fillStyle = "#4a3823";
  roundedRect(ctx, 392, 512, 92, 88, 5); ctx.fill();
  ctx.strokeStyle = "#241708";
  ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(392, 512); ctx.lineTo(484, 600);
  ctx.moveTo(484, 512); ctx.lineTo(392, 600);
  ctx.stroke();
  ctx.fillStyle = "#5a452c";
  roundedRect(ctx, 452, 548, 76, 52, 5); ctx.fill();
  ctx.stroke();
  // Coiled rope and a bucket catching drips.
  ctx.strokeStyle = "#a8895a";
  ctx.lineWidth = 7;
  for (let i = 0; i < 3; i += 1) {
    ctx.beginPath();
    ctx.ellipse(560, 592 - i * 7, 40 - i * 7, 13 - i * 2, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.fillStyle = "#33505a";
  ctx.beginPath();
  ctx.moveTo(828, 566); ctx.lineTo(884, 566); ctx.lineTo(876, 612); ctx.lineTo(836, 612);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "#223a42";
  ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "rgba(140,210,220,0.75)";
  ctx.beginPath(); ctx.ellipse(856, 568, 26, 5, 0, 0, Math.PI * 2); ctx.fill();
}

function drawFloodWater(ctx, t, now) {
  if (S.escaped) return; // dawn, falling tide, dry boots
  const level = S.flooded ? 470 : 624 - tideFraction(now) * 26;
  if (!S.flooded && tideFraction(now) < 0.55) return;
  ctx.fillStyle = "rgba(24,96,110,0.55)";
  ctx.beginPath();
  ctx.moveTo(0, 624);
  for (let x = 0; x <= VIEW_W; x += 32) {
    ctx.lineTo(x, level + Math.sin(x * 0.02 + t * 2.4) * 4);
  }
  ctx.lineTo(VIEW_W, 624);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = "rgba(220,250,248,0.7)";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= VIEW_W; x += 32) {
    const y = level + Math.sin(x * 0.02 + t * 2.4) * 4;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function formatClock(ms) {
  const total = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

function drawTopHud(ctx, t, now) {
  const bar = ctx.createLinearGradient(0, 0, 0, 58);
  bar.addColorStop(0, "#17323d");
  bar.addColorStop(1, "#0c1e26");
  ctx.fillStyle = bar;
  ctx.fillRect(0, 0, VIEW_W, 58);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, 57, VIEW_W, 2);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = INK;
  ctx.font = "bold 21px Georgia, serif";
  ctx.fillText("THE SUNKEN SIGNAL STATION", 22, 30);
  // Lock pips: the whole escape at a glance.
  lockStates().forEach((lock, i) => {
    const x = 404 + i * 146;
    ctx.fillStyle = lock.done ? "rgba(64,140,92,0.9)" : "rgba(52,78,88,0.9)";
    roundedRect(ctx, x, 12, 138, 34, 17); ctx.fill();
    ctx.strokeStyle = lock.done ? "#8fe3a8" : "#5d7c86";
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = lock.done ? "#eaffef" : "#c4d4d2";
    ctx.font = "bold 12.5px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(`${lock.done ? "✓ " : "🔒 "}${lock.label}`, x + 69, 30);
  });
  // Hint and restart buttons.
  for (const [rect, label, urgent] of [
    [ROOM_LAYOUT.hintButton, "💡 HINT", hintIsUrgent(now)],
    [ROOM_LAYOUT.restartButton, "↺ RESTART", false],
  ]) {
    ctx.fillStyle = urgent ? `rgba(201,162,77,${0.75 + 0.25 * Math.sin(t * 6)})` : "#24434f";
    roundedRect(ctx, rect.x, rect.y, rect.w, rect.h, 9); ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = urgent ? "#2e2005" : INK;
    ctx.font = "bold 14px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1);
  }
  // Tide gauge and clock.
  const gx = 1052;
  ctx.textAlign = "left";
  ctx.fillStyle = "#9fc4c9";
  ctx.font = "bold 12px Georgia, serif";
  ctx.fillText("TIDE TO THE SILL", gx, 18);
  ctx.fillStyle = "#0a1a21";
  roundedRect(ctx, gx, 28, 128, 14, 7); ctx.fill();
  const frac = tideFraction(now);
  const tideGrad = ctx.createLinearGradient(gx, 0, gx + 128, 0);
  tideGrad.addColorStop(0, "#2e9db0");
  tideGrad.addColorStop(1, frac > 0.75 ? "#c8402f" : "#57c9c0");
  ctx.fillStyle = tideGrad;
  if (frac > 0.01) {
    roundedRect(ctx, gx + 2, 30, Math.max(8, 124 * frac), 10, 5); ctx.fill();
  }
  ctx.fillStyle = INK;
  ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "right";
  ctx.fillText(formatClock(elapsedMs(now)), 1258, 30);
}

function drawObjectiveBanner(ctx) {
  ctx.font = "italic 17px Georgia, serif";
  const text = objectiveText();
  const w = Math.min(880, ctx.measureText(text).width + 36);
  ctx.fillStyle = "rgba(8,22,29,0.82)";
  roundedRect(ctx, 22, 68, w, 34, 17); ctx.fill();
  ctx.strokeStyle = "rgba(201,162,77,0.75)";
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = "#f2e6c4";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 40, 86);
}

function drawInventoryBar(ctx, now) {
  const bar = ROOM_LAYOUT.inventoryBar;
  const g = ctx.createLinearGradient(0, bar.y, 0, bar.y + bar.h);
  g.addColorStop(0, "#1a3038");
  g.addColorStop(1, "#0a181f");
  ctx.fillStyle = g;
  ctx.fillRect(0, bar.y, VIEW_W, bar.h);
  ctx.fillStyle = BRASS;
  ctx.fillRect(0, bar.y, VIEW_W, 2);
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = "#9fc4c9";
  ctx.font = "bold 13px Georgia, serif";
  ctx.fillText("INVENTORY", 22, bar.y + 20);
  ctx.font = "12.5px Georgia, serif";
  ctx.fillStyle = "#7d9aa0";
  ctx.fillText("keys 1–4 select", 22, bar.y + 46);
  ctx.fillText("H hint · R restart", 22, bar.y + 66);
  ctx.fillText("Esc step back", 22, bar.y + 86);
  const slots = ["crank", "key", "note", "fuse"];
  slots.forEach((id, i) => {
    const x = 150 + i * 118;
    const y = bar.y + 12;
    const held = S.inventory.includes(id);
    const selected = S.selectedItem === id;
    ctx.fillStyle = held ? "rgba(46,74,84,0.95)" : "rgba(24,42,50,0.7)";
    roundedRect(ctx, x, y, 108, 72, 10); ctx.fill();
    ctx.strokeStyle = selected ? "#ffd98c" : held ? BRASS : "#33505a";
    ctx.lineWidth = selected ? 3.5 : 2;
    ctx.stroke();
    ctx.fillStyle = "#7d9aa0";
    ctx.font = "bold 12px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(String(i + 1), x + 8, y + 13);
    if (held) {
      drawItemIcon(ctx, id, x + 54, y + 30, 40);
      ctx.fillStyle = INK;
      ctx.font = "bold 13.5px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(ITEM_CATALOGUE[id].name, x + 54, y + 60);
    } else {
      ctx.fillStyle = "rgba(125,154,160,0.55)";
      ctx.font = "italic 13px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText(id === "fuse" && S.fuseInstalled ? "fitted ✓" : "— empty —", x + 54, y + 38);
    }
  });
  // The keeper's running narration, right of the slots.
  const tx = 640;
  ctx.fillStyle = "rgba(8,22,29,0.85)";
  roundedRect(ctx, tx, bar.y + 12, 618, 72, 10); ctx.fill();
  ctx.strokeStyle = "rgba(201,162,77,0.55)";
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.fillStyle = "#f2e6c4";
  ctx.font = "16.5px Georgia, serif";
  ctx.textAlign = "left";
  wrapText(ctx, S.toastText, tx + 16, bar.y + 30, 586, 21, 3);
}

export function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
  const words = text.split(" ");
  let line = "";
  let drawn = 0;
  for (const word of words) {
    const trial = line ? `${line} ${word}` : word;
    if (ctx.measureText(trial).width > maxWidth && line) {
      ctx.fillText(line, x, y + drawn * lineHeight);
      drawn += 1;
      if (drawn >= maxLines) return;
      line = word;
    } else {
      line = trial;
    }
  }
  if (line && drawn < maxLines) ctx.fillText(line, x, y + drawn * lineHeight);
}

function drawHoverHighlight(ctx) {
  if (!S.hoverRect || S.view !== "room") return;
  const r = S.hoverRect;
  ctx.strokeStyle = "rgba(255,217,140,0.95)";
  ctx.lineWidth = 3;
  ctx.setLineDash([9, 6]);
  roundedRect(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 12);
  ctx.stroke();
  ctx.setLineDash([]);
  if (S.hoverLabel) {
    ctx.font = "bold 15px Georgia, serif";
    const w = ctx.measureText(S.hoverLabel).width + 24;
    const lx = Math.max(8, Math.min(VIEW_W - w - 8, r.x + r.w / 2 - w / 2));
    const ly = Math.max(64, r.y - 40);
    ctx.fillStyle = "rgba(8,22,29,0.92)";
    roundedRect(ctx, lx, ly, w, 30, 15); ctx.fill();
    ctx.strokeStyle = BRASS;
    ctx.lineWidth = 1.6; ctx.stroke();
    ctx.fillStyle = "#ffe9a8";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(S.hoverLabel, lx + w / 2, ly + 16);
  }
}

function drawEndingCard(ctx) {
  if (!S.escaped && !S.flooded) return;
  ctx.fillStyle = S.escaped ? "rgba(20,26,20,0.45)" : "rgba(6,20,28,0.62)";
  ctx.fillRect(0, 58, VIEW_W, 566);
  const cardW = 620;
  const cardX = (VIEW_W - cardW) / 2 - 120;
  const cardY = 196;
  ctx.fillStyle = "rgba(12,28,34,0.94)";
  roundedRect(ctx, cardX, cardY, cardW, 252, 18); ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3; ctx.stroke();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  if (S.escaped) {
    ctx.fillStyle = "#ffe9a8";
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText("🌅 YOU ARE OUT", cardX + cardW / 2, cardY + 52);
    ctx.fillStyle = INK;
    ctx.font = "19px Georgia, serif";
    ctx.textAlign = "left";
    wrapText(ctx, "Dawn on the harbour wall, tide falling, lamp still turning behind you. The station keeps its secret; you keep the morning.", cardX + 46, cardY + 104, cardW - 92, 26, 3);
    ctx.textAlign = "center";
    ctx.font = "bold 21px Georgia, serif";
    ctx.fillStyle = "#8fe3a8";
    ctx.fillText(`Escaped in ${formatClock(S.finishedElapsedMs)} · ${S.hintsUsed} hint${S.hintsUsed === 1 ? "" : "s"} · ${S.wrongAttempts} wrong turns`, cardX + cardW / 2, cardY + 176);
    ctx.fillStyle = "#ffd98c";
    ctx.font = "bold 23px Georgia, serif";
    ctx.fillText(escapeRating(), cardX + cardW / 2, cardY + 208);
  } else {
    ctx.fillStyle = "#a8d8e0";
    ctx.font = "bold 38px Georgia, serif";
    ctx.fillText("🌊 THE TIDE WINS", cardX + cardW / 2, cardY + 56);
    ctx.fillStyle = INK;
    ctx.font = "19px Georgia, serif";
    ctx.textAlign = "left";
    wrapText(ctx, "Water over the sill, lamp drowned, chart ink running. The harbour keeps the keeper tonight — but the night can be tried again.", cardX + 46, cardY + 112, cardW - 92, 26, 3);
    ctx.textAlign = "center";
  }
  ctx.fillStyle = "#9fc4c9";
  ctx.font = "italic 16px Georgia, serif";
  ctx.fillText("Press R or RESTART to keep the station again", cardX + cardW / 2, cardY + 232);
}

export function drawWholeRoom(ctx, t, now) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  drawIronWalls(ctx, t);
  drawPortholeSea(ctx, t, now);
  drawTideChart(ctx);
  drawDrawerUnit(ctx, t);
  drawCratesAndRope(ctx);
  drawSignalLamp(ctx, t);
  drawFuseBoxAndPanel(ctx, t);
  drawHatchDoor(ctx, t);
  drawFloodWater(ctx, t, now);
  drawHoverHighlight(ctx);
  drawObjectiveBanner(ctx);
  drawTopHud(ctx, t, now);
  drawInventoryBar(ctx, now);
  drawEndingCard(ctx);
}
