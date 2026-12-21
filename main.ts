// Aurora Post — hand-in program (Node 22, standard library only).
//
// The game is the game/ folder beside this file: plain static files a desktop
// browser loads offline (game/index.html plus its ES modules, no library, no
// network). This program copies game/ and screenshots/ to the output directory
// (/output in the grader, MAKEFUN_OUTPUT_DIR locally) and writes dossier.json
// with buildDossier from the vendored make.fun library, so the dossier the
// judge reads is byte for byte what the gate rebuilds.
//
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Play locally: open game/index.html in a desktop browser.

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The competition's dossier caps: at most 4 screenshots of 256 KiB, the game
// tree bounded well inside the output cap, source text capped at 160 KiB.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function fail(message: string): never {
  console.error(`main.ts: ${message}`);
  process.exit(1);
}

// Fail loudly before copying if the entry is incomplete, so a local run says
// exactly what is missing instead of producing a half dossier.
for (const required of ['game/index.html', 'game/src/main.js', 'screenshots']) {
  if (!existsSync(join(here, required))) fail(`missing ${required} beside main.ts`);
}
const shots = readdirSync(join(here, 'screenshots'))
  .filter((name) => !name.startsWith('.'))
  .sort();
if (shots.length < 3 || shots.length > 4) {
  fail(`screenshots/ holds ${shots.length} images, the entry needs 3 or 4`);
}
for (const name of shots) {
  const bytes = statSync(join(here, 'screenshots', name)).size;
  if (!/\.(png|jpe?g)$/i.test(name)) fail(`screenshots/${name} is not a PNG or JPEG`);
  if (bytes > 262144) fail(`screenshots/${name} is ${bytes} bytes, over the 256 KiB cap`);
}

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

let dossier: Uint8Array;
try {
  dossier = buildDossier(out, caps);
} catch (err) {
  if (err instanceof DossierError) fail(`buildDossier refuses this entry: ${err.message}`);
  throw err;
}
// Determinism self-check, before writing: the gate rebuilds the dossier from
// game/ and screenshots/ and compares byte for byte, so prove here that a
// second build over the same output is identical and inside the 1.5 MiB cap.
// (After writing, dossier.json itself sits in the output tree, so the check
// must run first.)
const dossierBytes = Buffer.byteLength(dossier);
if (dossierBytes > 1572864) fail(`dossier.json is ${dossierBytes} bytes, over the 1.5 MiB cap`);
if (!Buffer.from(buildDossier(out, caps)).equals(Buffer.from(dossier))) {
  fail('dossier.json is not deterministic across two builds');
}
writeFileSync(join(out, 'dossier.json'), dossier);
let fingerprint = 0x811c9dc5;
for (const byte of dossier) {
  fingerprint ^= byte;
  fingerprint = Math.imul(fingerprint, 0x01000193) >>> 0;
}

const gameFiles = readdirSync(join(here, 'game', 'src')).length + 1;
console.log(
  `Aurora Post handed in: ${gameFiles} game files, ${shots.length} screenshots ` +
  `(${shots.join(', ')}), dossier.json ${dossierBytes} bytes, deterministic, ` +
  `fingerprint ${fingerprint.toString(16).padStart(8, '0')} -> ${out}`,
);
