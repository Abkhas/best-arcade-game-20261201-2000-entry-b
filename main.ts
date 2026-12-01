// STAR HOOK — main.ts
// The entrypoint for this arcade entry (Node 22+, standard library only).
// What it does, in order: copy game/ and screenshots/ from beside this
// file into the output directory, then write output/dossier.json with the
// vendored make.fun library's buildDossier. The grader runs this file with
// cwd "/" (node /bot/main.ts), so every path here is resolved from this
// file's own location via import.meta.url — never from the working dir.
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { chmodSync, cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

// Resolve from this file, not from cwd: the grader's cwd is "/".
const here = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(outDir, { recursive: true });
cpSync(join(here, 'game'), join(outDir, 'game'), { recursive: true });
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(outDir, 'screenshots'), { recursive: true });
}

// The scorer's own caps: text_max_bytes shapes the dossier bytes; the
// rest refuse an entry the scorer would refuse (more than 4 screenshots
// or one over 256 KiB; more than 993 files in game/ or 48 MiB of game
// files, or a path under game/ over 1000 bytes).
const CAPS: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// buildDossier returns a Uint8Array: write it DIRECTLY. Never
// JSON.stringify it — that would write a quoted base64 string, not bytes.
const dossierPath = join(outDir, 'dossier.json');
try {
  writeFileSync(dossierPath, buildDossier(outDir, CAPS));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at its first refusal; say what it refused and exit 1.
  // A local run (above) is where you read this before you submit.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  process.exitCode = 1;
}
// writeFileSync's mode option is still masked by umask (it can land 640),
// so set the mode explicitly: the grader reads the output as another user.
chmodSync(dossierPath, 0o644);
