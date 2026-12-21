// The Sunken Signal Station — hand-in program for the make.fun escape room bounty.
// Copies the finished game and its screenshots to the output directory and
// writes the dossier the judges read, built by the kit's own library from
// the game/ and screenshots/ folders at the repository root.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";
const gameDir = join(repoRoot, "game");
const shotsDir = join(repoRoot, "screenshots");

if (!existsSync(join(gameDir, "index.html"))) {
  throw new Error("game/index.html is missing — nothing to hand in");
}
if (!existsSync(shotsDir)) {
  throw new Error("screenshots/ is missing — the judges need their pictures");
}

mkdirSync(outputDir, { recursive: true });
cpSync(gameDir, join(outputDir, "game"), { recursive: true });
cpSync(shotsDir, join(outputDir, "screenshots"), { recursive: true });

// The dossier text cap the bounty rules name: 160 KiB of source.
const dossier = buildDossier(repoRoot, { text_max_bytes: 163840 });
const dossierPath = join(outputDir, "dossier.json");
if (typeof dossier === "string" || dossier instanceof Uint8Array) {
  writeFileSync(dossierPath, dossier);
} else {
  writeFileSync(dossierPath, JSON.stringify(dossier));
}
console.log("handed in: game/, screenshots/ and dossier.json ->", outputDir);
