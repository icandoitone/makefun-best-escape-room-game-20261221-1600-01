// closeup-rendering.js — leaning in close: the dial drawer, the chart,
// the keeper's note, and the hatch with its keypad and great wheel.

import { S, DIAL_SYMBOLS } from "./state-and-puzzles.js";
import { drawSymbolGlyph, drawItemIcon, wrapText, VIEW_W } from "./room-rendering.js";

export const CLOSEUP_LAYOUT = {
  panel: { x: 220, y: 84, w: 840, h: 512 },
  closeButton: { x: 992, y: 100, w: 48, h: 40 },
  dialCenters: [
    { x: 430, y: 372, r: 80 },
    { x: 640, y: 372, r: 80 },
    { x: 850, y: 372, r: 80 },
  ],
  drawerHandleButton: { x: 480, y: 502, w: 320, h: 56 },
  keypadDigits: [], // filled below: {digit, x, y, w, h}
  keypadClearButton: { x: 756, y: 492, w: 96, h: 48 },
  wheelLeftButton: { x: 300, y: 492, w: 150, h: 56 },
  wheelRightButton: { x: 472, y: 492, w: 150, h: 56 },
};
for (let row = 0; row < 3; row += 1) {
  for (let col = 0; col < 3; col += 1) {
    CLOSEUP_LAYOUT.keypadDigits.push({
      digit: row * 3 + col + 1,
      x: 756 + col * 104,
      y: 252 + row * 78,
      w: 92,
      h: 66,
    });
  }
}
CLOSEUP_LAYOUT.keypadDigits.push({ digit: 0, x: 860, y: 486, w: 92, h: 54 });

const INK = "#e8dcc0";
const BRASS = "#c9a24d";

function roundedRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawCloseupShell(ctx, title) {
  ctx.fillStyle = "rgba(4,14,19,0.72)";
  ctx.fillRect(0, 58, VIEW_W, 566);
  const p = CLOSEUP_LAYOUT.panel;
  const g = ctx.createLinearGradient(p.x, p.y, p.x, p.y + p.h);
  g.addColorStop(0, "#2c454f");
  g.addColorStop(1, "#16282f");
  ctx.fillStyle = g;
  roundedRect(ctx, p.x, p.y, p.w, p.h, 18); ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "bold 27px Georgia, serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText(title, p.x + 30, p.y + 38);
  const c = CLOSEUP_LAYOUT.closeButton;
  ctx.fillStyle = "#7e2b1f";
  roundedRect(ctx, c.x, c.y, c.w, c.h, 10); ctx.fill();
  ctx.strokeStyle = "#e8b4a0";
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#fff";
  ctx.font = "bold 22px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("✕", c.x + c.w / 2, c.y + c.h / 2 + 1);
  ctx.fillStyle = "#9fc4c9";
  ctx.font = "italic 14px Georgia, serif";
  ctx.textAlign = "right";
  ctx.fillText("Esc to step back", c.x - 14, c.y + c.h / 2);
}

function drawChartStrip(ctx, x, y) {
  // The clue, carried into the closeup: red-circled marks in order.
  ctx.fillStyle = "#f4e8c8";
  roundedRect(ctx, x, y, 560, 86, 8); ctx.fill();
  ctx.strokeStyle = "#a68d58";
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#43351a";
  ctx.font = "bold 16px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("TIDE CHART — circled marks:", x + 18, y + 26);
  const clue = ["wave", "moon", "shell"];
  clue.forEach((id, i) => {
    const cx = x + 120 + i * 170;
    drawSymbolGlyph(ctx, id, cx, y + 56, 44, "#274b57");
    ctx.strokeStyle = "#b3392e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(cx, y + 56, 34, 26, -0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#b3392e";
    ctx.font = "bold 18px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1), cx + 48, y + 58);
    if (i < 2) {
      ctx.fillStyle = "#43351a";
      ctx.font = "bold 24px Georgia, serif";
      ctx.fillText("→", cx + 84, y + 58);
    }
  });
}

function drawDrawerCloseup(ctx) {
  drawCloseupShell(ctx, "🔒 LOCK 1 · THE BRASS DRAWER");
  drawChartStrip(ctx, 360, 146);
  ctx.fillStyle = INK;
  ctx.font = "italic 17px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Click each dial to turn it. Match the chart, then pull the handle.", 640, 262);
  CLOSEUP_LAYOUT.dialCenters.forEach((dial, i) => {
    const symbol = DIAL_SYMBOLS[S.dials[i]];
    const g = ctx.createRadialGradient(dial.x - 22, dial.y - 22, 8, dial.x, dial.y, dial.r);
    g.addColorStop(0, "#f0d48c");
    g.addColorStop(0.65, BRASS);
    g.addColorStop(1, "#8a6c2a");
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(dial.x, dial.y, dial.r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#3a2a08";
    ctx.lineWidth = 4; ctx.stroke();
    for (let k = 0; k < 24; k += 1) {
      const a = (k / 24) * Math.PI * 2;
      ctx.strokeStyle = "rgba(58,42,8,0.65)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(dial.x + Math.cos(a) * (dial.r - 10), dial.y + Math.sin(a) * (dial.r - 10));
      ctx.lineTo(dial.x + Math.cos(a) * (dial.r - 2), dial.y + Math.sin(a) * (dial.r - 2));
      ctx.stroke();
    }
    drawSymbolGlyph(ctx, symbol.id, dial.x, dial.y - 6, 84, "#2e2005");
    ctx.fillStyle = "#2e2005";
    ctx.font = "bold 19px Georgia, serif";
    ctx.fillText(symbol.label.toUpperCase(), dial.x, dial.y + 52);
    ctx.fillStyle = "#b3392e";
    ctx.beginPath();
    ctx.moveTo(dial.x - 11, dial.y - dial.r - 16);
    ctx.lineTo(dial.x + 11, dial.y - dial.r - 16);
    ctx.lineTo(dial.x, dial.y - dial.r - 2);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#9fc4c9";
    ctx.font = "bold 15px Georgia, serif";
    ctx.fillText(`DIAL ${i + 1} · CLICK TO TURN ⟳`, dial.x, dial.y + dial.r + 24);
  });
  const btn = CLOSEUP_LAYOUT.drawerHandleButton;
  ctx.fillStyle = S.drawerOpen ? "#3f7a52" : "#8a6c2a";
  roundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
  ctx.strokeStyle = "#ffe9a8";
  ctx.lineWidth = 2.5; ctx.stroke();
  ctx.fillStyle = "#fff6da";
  ctx.font = "bold 21px Georgia, serif";
  ctx.fillText(S.drawerOpen ? "✓ OPEN — CRANK, KEY & NOTE TAKEN" : "PULL THE HANDLE", btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
}

function drawChartCloseup(ctx) {
  drawCloseupShell(ctx, "📜 THE TIDE CHART");
  const x = 440;
  const y = 140;
  const w = 400;
  const h = 420;
  const paper = ctx.createLinearGradient(x, y, x, y + h);
  paper.addColorStop(0, "#f7ecc9");
  paper.addColorStop(1, "#e2d0a4");
  ctx.fillStyle = paper;
  roundedRect(ctx, x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = "#a68d58";
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#43351a";
  ctx.textAlign = "center";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("TIDE CHART", x + w / 2, y + 46);
  ctx.font = "italic 17px Georgia, serif";
  ctx.fillText("high water marks, kept by hand", x + w / 2, y + 76);
  const rows = [
    { symbol: "wave", text: "first flood" },
    { symbol: "moon", text: "moon tide" },
    { symbol: "shell", text: "shell line" },
  ];
  rows.forEach((row, i) => {
    const ry = y + 150 + i * 84;
    drawSymbolGlyph(ctx, row.symbol, x + 82, ry - 8, 62, "#274b57");
    ctx.strokeStyle = "#b3392e";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(x + 82, ry - 8, 46, 36, -0.08, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "#43351a";
    ctx.font = "21px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillText(row.text, x + 148, ry - 4);
    ctx.fillStyle = "#b3392e";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText(String(i + 1), x + 352, ry - 4);
  });
  ctx.fillStyle = "#6b5836";
  ctx.font = "italic 15.5px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("circled in red, top to bottom", x + w / 2, y + h - 26);
}

function drawNoteCloseup(ctx) {
  drawCloseupShell(ctx, "✉ THE KEEPER'S NOTE");
  const x = 400;
  const y = 156;
  const w = 480;
  const h = 380;
  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(-0.012);
  ctx.translate(-w / 2, -h / 2);
  const paper = ctx.createLinearGradient(0, 0, 0, h);
  paper.addColorStop(0, "#f7ecc9");
  paper.addColorStop(1, "#e6d5ac");
  ctx.fillStyle = paper;
  roundedRect(ctx, 0, 0, w, h, 6); ctx.fill();
  ctx.strokeStyle = "#a68d58";
  ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = "#43351a";
  ctx.textAlign = "left";
  ctx.font = "italic 23px Georgia, serif";
  const lines = [
    "If the hatch has you, keeper,",
    "do not curse the tide. Work.",
    "",
    "The drawer copies the chart.",
    "Wind the lamp slow — the",
    "harbour answers in numbers,",
    "and its light finds what the",
    "dark was keeping for you.",
    "",
    "Then mind the wheel's arrows.",
    "— M., last keeper but one",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 44, 58 + i * 30));
  drawItemIcon(ctx, "key", w - 62, h - 52, 56);
  ctx.restore();
}

function drawHatchCloseup(ctx, t) {
  drawCloseupShell(ctx, "🔒 LOCK 3 · THE HATCH");
  // Wheel on the left.
  const cx = 462;
  const cy = 322;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(S.wheelAngle);
  ctx.strokeStyle = "#a33b2c";
  ctx.lineWidth = 24;
  ctx.beginPath(); ctx.arc(0, 0, 104, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = "rgba(255,220,200,0.35)";
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, 0, 94, Math.PI * 1.05, Math.PI * 1.55); ctx.stroke();
  ctx.strokeStyle = "#7e2b1f";
  ctx.lineWidth = 17;
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * 104, Math.sin(a) * 104);
    ctx.stroke();
    ctx.fillStyle = "#a33b2c";
    ctx.beginPath(); ctx.arc(Math.cos(a) * 122, Math.sin(a) * 122, 15, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = BRASS;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // Worn rim arrows, big and readable.
  ctx.fillStyle = "rgba(14,26,32,0.9)";
  roundedRect(ctx, cx - 118, 452, 236, 36, 9); ctx.fill();
  ctx.strokeStyle = BRASS;
  ctx.lineWidth = 2; ctx.stroke();
  ctx.font = "bold 15px Georgia, serif";
  ctx.fillStyle = "#9fc4c9";
  ctx.textAlign = "center";
  ctx.fillText("ARROWS WORN INTO THE RIM:", cx, 446);
  ctx.font = "bold 30px Georgia, serif";
  ["⟳", "⟳", "⟲"].forEach((arrow, i) => {
    ctx.fillStyle = i < S.wheelProgress ? "#8fe3a8" : "#ffe9a8";
    ctx.fillText(arrow, cx - 56 + i * 56, 471);
  });
  for (const [btn, label] of [
    [CLOSEUP_LAYOUT.wheelLeftButton, "⟲ TURN LEFT"],
    [CLOSEUP_LAYOUT.wheelRightButton, "TURN RIGHT ⟳"],
  ]) {
    ctx.fillStyle = S.keypadUnlocked ? "#7e2b1f" : "#3a4a52";
    roundedRect(ctx, btn.x, btn.y, btn.w, btn.h, 12); ctx.fill();
    ctx.strokeStyle = "#ffe9a8";
    ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = "#fff6da";
    ctx.font = "bold 17px Georgia, serif";
    ctx.fillText(label, btn.x + btn.w / 2, btn.y + btn.h / 2 + 1);
  }
  // Keypad on the right.
  const kx = 740;
  ctx.fillStyle = "#14232b";
  roundedRect(ctx, kx, 140, 300, 416, 14); ctx.fill();
  ctx.strokeStyle = S.fuseInstalled ? "#57c98a" : "#43565e";
  ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = INK;
  ctx.font = "bold 18px Georgia, serif";
  ctx.fillText("HATCH KEYPAD", kx + 150, 166);
  ctx.fillStyle = S.fuseInstalled ? "#0d2b1c" : "#0a1418";
  roundedRect(ctx, kx + 24, 184, 252, 52, 8); ctx.fill();
  ctx.strokeStyle = "rgba(140,255,170,0.4)";
  ctx.lineWidth = 1.6; ctx.stroke();
  ctx.font = "bold 34px 'Courier New', monospace";
  ctx.fillStyle = S.fuseInstalled ? "#8fe3a8" : "#54666c";
  const shown = S.keypadUnlocked ? "OPEN ✓" : (S.keypadEntry + "···").slice(0, 3).split("").join(" ");
  ctx.fillText(S.fuseInstalled ? shown : "NO POWER", kx + 150, 211);
  if (!S.fuseInstalled) {
    ctx.fillStyle = "#e8b4a0";
    ctx.font = "italic 15.5px Georgia, serif";
    wrapText(ctx, "Dead until the fuse box is fed. The lamp knows where a fuse sleeps.", kx + 30, 262, 240, 22, 3);
  }
  for (const key of CLOSEUP_LAYOUT.keypadDigits) {
    const g = ctx.createLinearGradient(key.x, key.y, key.x, key.y + key.h);
    g.addColorStop(0, S.fuseInstalled ? "#38606e" : "#24363f");
    g.addColorStop(1, S.fuseInstalled ? "#1d363f" : "#16242c");
    ctx.fillStyle = g;
    roundedRect(ctx, key.x, key.y, key.w, key.h, 10); ctx.fill();
    ctx.strokeStyle = "rgba(201,162,77,0.7)";
    ctx.lineWidth = 1.8; ctx.stroke();
    ctx.fillStyle = "#ffe9a8";
    ctx.font = "bold 28px Georgia, serif";
    ctx.fillText(String(key.digit), key.x + key.w / 2, key.y + key.h / 2 + 1);
  }
  const clear = CLOSEUP_LAYOUT.keypadClearButton;
  ctx.fillStyle = "#5a4632";
  roundedRect(ctx, clear.x, clear.y, clear.w, clear.h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(201,162,77,0.7)";
  ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.font = "bold 16px Georgia, serif";
  ctx.fillText("CLEAR", clear.x + clear.w / 2, clear.y + clear.h / 2 + 1);
  ctx.fillStyle = "#9fc4c9";
  ctx.font = "italic 15px Georgia, serif";
  ctx.fillText(S.codeKnown ? "the buoys lit 7 · 3 · 9" : "three digits, lit by the lamp", kx + 150, 576);
}

export function drawCloseup(ctx, t) {
  if (S.view === "drawer") drawDrawerCloseup(ctx);
  else if (S.view === "chart") drawChartCloseup(ctx);
  else if (S.view === "note") drawNoteCloseup(ctx);
  else if (S.view === "hatch") drawHatchCloseup(ctx, t);
}
