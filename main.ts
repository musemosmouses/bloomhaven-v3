// BLOOMHAVEN v3 — the hand-in program (Node 22, standard library only).
// It copies this repository's game/ and screenshots/ into /output and writes
// /output/dossier.json with the vendored make.fun library, which the gate
// rebuilds and compares byte for byte. Outside the grader, the environment
// variable MAKEFUN_OUTPUT_DIR stands in for /output:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// Two rules the grader enforces and this program respects: it never deletes
// or empties the output directory itself (the grader owns it, and removing it
// fails on a read-only parent), and it never copies a dotfile into /output
// (the gate refuses output paths that are not plain relative names, so the
// .gitkeep files that keep empty folders on GitHub stay in the repo only).

import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The gate's caps for this bounty (see the kit's competition.yaml): the
// dossier text is capped at 160 KiB, at most 4 screenshots of 256 KiB each,
// game/ at most 993 entries and 48 MiB, paths at most 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

// A filter for cpSync that drops every dotfile: .gitkeep and friends belong
// to the repository, never to the handed-in output tree.
function skipDotfiles(src: string): boolean {
  const base = src.split('/').pop() ?? '';
  return !base.startsWith('.');
}

mkdirSync(outDir, { recursive: true });
cpSync(join(repoRoot, 'game'), join(outDir, 'game'), {
  recursive: true,
  filter: skipDotfiles,
});
mkdirSync(join(outDir, 'screenshots'), { recursive: true });
if (existsSync(join(repoRoot, 'screenshots'))) {
  cpSync(join(repoRoot, 'screenshots'), join(outDir, 'screenshots'), {
    recursive: true,
    filter: skipDotfiles,
  });
}

try {
  writeFileSync(join(outDir, 'dossier.json'), buildDossier(outDir, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  // buildDossier stops at the first refusal; say plainly what it refused so
  // a local run (above) shows it before anything is submitted.
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(
    `main.ts: caps in force — ${DOSSIER_MAX_IMAGES} screenshots max, ` +
      `${DOSSIER_MAX_BYTES} bytes each, dossier text ${caps.text_max_bytes} bytes.`,
  );
  process.exitCode = 1;
}

