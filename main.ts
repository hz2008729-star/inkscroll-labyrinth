// Inkscroll Labyrinth hand-in program (Node 22, standard library only).
// The playable game is the static site under game/; this program copies
// game/ and screenshots/ beside it into the output directory and writes
// dossier.json with the vendored make.fun library, after checking the
// copied tree really holds a page and three or four modest screenshots.
// Locally: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const root = dirname(fileURLToPath(import.meta.url));
const destination = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const MAX_SHOT_BYTES = 256 * 1024;

mkdirSync(destination, { recursive: true });
cpSync(join(root, 'game'), join(destination, 'game'), { recursive: true });
if (existsSync(join(root, 'screenshots'))) {
  cpSync(join(root, 'screenshots'), join(destination, 'screenshots'), { recursive: true });
}

const problems: string[] = [];
if (!existsSync(join(destination, 'game', 'index.html'))) {
  problems.push('game/index.html did not arrive in the output tree');
}
const shotDir = join(destination, 'screenshots');
const shots = existsSync(shotDir)
  ? readdirSync(shotDir).filter((name) => !name.startsWith('.')).sort()
  : [];
if (shots.length < 3 || shots.length > 4) {
  problems.push(`expected 3 or 4 screenshots, found ${shots.length}`);
}
for (const name of shots) {
  const bytes = statSync(join(shotDir, name)).size;
  if (bytes > MAX_SHOT_BYTES) problems.push(`${name} is ${bytes} bytes, over the screenshot cap`);
}
if (problems.length > 0) {
  console.error(`main.ts: refusing to write a dossier:\n${problems.map((p) => `  ${p}`).join('\n')}`);
  process.exit(1);
}

const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: MAX_SHOT_BYTES },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};
try {
  writeFileSync(join(destination, 'dossier.json'), buildDossier(destination, caps));
  console.log(`main.ts: dossier written for ${shots.length} screenshots`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: dossier refused: ${err.message}`);
  process.exitCode = 1;
}
