// Golden Hour Strikers — the hand-in program (Node 22, standard library only).
//
// It copies this repository's game/ and screenshots/ beside this file into
// the output directory and writes output/dossier.json with the vendored
// make.fun library, exactly as the kit's starter does. Paths resolve from
// this file's own location (import.meta.url), never from the working
// directory, so the grader can run it from anywhere:
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts        # local check
//   node main.ts                               # grader: writes /output

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's caps: 160 KiB of dossier text, at most 4 screenshots of
// 256 KiB each, at most 993 files / 48 MiB under game/.
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  const dossier = buildDossier(out, caps);
  writeFileSync(join(out, 'dossier.json'), dossier);
  // A short hand-in summary, so a local run shows what the grader will see.
  const shots = readdirSync(join(out, 'screenshots')).filter((n) => !n.startsWith('.'));
  const gameFiles = readdirSync(join(out, 'game', 'src')).length + 1; // src files + index.html
  console.log(
    `Golden Hour Strikers handed in to ${out} — dossier ${dossier.length} bytes, ` +
      `${shots.length} screenshots (${shots.join(', ')}), ${gameFiles} game files`,
  );
} catch (err) {
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
