// Lumen Harvest — the entrypoint. It hands the game in: it copies game/ and
// screenshots/ from this repository into the output directory and writes
// dossier.json there, with buildDossier from vendor/makefun-game.ts.
//
// It runs under the grader as user 65534, from the / working directory, with
// the repository read-only at MAKEFUN_BOT_DIR and a writable, empty output
// directory at MAKEFUN_OUTPUT_DIR. So it never leans on the working
// directory, never removes, renames, recreates or re-modes the output
// directory itself — it only clears the entries inside it — and it leaves
// every file world-readable and every directory world-readable and
// enterable, so the grader can read what it hands in. Node 22 standard
// library only; a second run over the same output writes the same bytes.

import { chmodSync, cpSync, lstatSync, mkdirSync, readdirSync, rmSync, rmdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { buildDossier } from './vendor/makefun-game.ts';

// The repository: where the grader mounted it, else beside this program.
// The output directory: where the grader put it, else /output.
const repoRoot = process.env.MAKEFUN_BOT_DIR || dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

/**
 * Remove one entry that sits inside the output directory. A directory copied
 * out of the read-only repository keeps its read-only mode, so it is made
 * writable first — otherwise its contents could not be removed on a later
 * run over the same output. A link or a plain file just goes.
 */
function clearEntry(target: string): void {
  const info = lstatSync(target);
  if (!info.isDirectory()) {
    rmSync(target, { force: true });
    return;
  }
  chmodSync(target, 0o755);
  for (const name of readdirSync(target)) clearEntry(join(target, name));
  rmdirSync(target);
}

/**
 * Walk a copied tree and leave every file world-readable and every
 * directory world-readable and enterable, whatever mode the read-only
 * repository's files carried. Links are left alone.
 */
function openTree(target: string): void {
  const info = lstatSync(target);
  if (info.isDirectory()) {
    chmodSync(target, 0o755);
    for (const name of readdirSync(target)) openTree(join(target, name));
    return;
  }
  if (info.isFile()) chmodSync(target, 0o644);
}

// The output directory itself is a mount this program may not remove,
// rename, recreate or re-mode, so it stays put and only its entries are
// cleared; it starts empty under the grader, and a second run clears what
// the first run left.
mkdirSync(outDir, { recursive: true });
for (const name of readdirSync(outDir)) clearEntry(join(outDir, name));

const gameOut = join(outDir, 'game');
const shotsOut = join(outDir, 'screenshots');
cpSync(join(repoRoot, 'game'), gameOut, { recursive: true });
cpSync(join(repoRoot, 'screenshots'), shotsOut, { recursive: true });
openTree(gameOut);
openTree(shotsOut);

const dossierPath = join(outDir, 'dossier.json');
writeFileSync(
  dossierPath,
  buildDossier(outDir, {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 50331648,
  }),
);
chmodSync(dossierPath, 0o644);
