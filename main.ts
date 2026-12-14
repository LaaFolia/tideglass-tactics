// Tideglass Tactics — make.fun entrypoint (Node 22, standard library only).
// The game itself is the static game/ folder beside this file: plain HTML + ES modules,
// no libraries and no network requests, playable offline in a desktop browser.
// This program hands the entry in: it copies game/ and screenshots/ to the output
// directory and writes dossier.json there with the vendored make.fun library, using
// the same caps the bounty scorer applies (4 screenshots max, 256 KiB each).
//
// Play locally:  node serve.ts        then open http://localhost:8080
// Build dossier: mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Caps mirror the scorer's reference gate so a local run fails exactly where grading would.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  console.log(`Tideglass Tactics: dossier written to ${join(out, 'dossier.json')} (${dossier.length} bytes)`);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`Tideglass Tactics: dossier refused — ${err.message}`);
    console.error('Fix the named file/cap and run again; the grader keeps its own run output.');
    process.exitCode = 1;
  } else {
    throw err;
  }
}
