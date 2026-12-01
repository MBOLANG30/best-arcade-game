// VOIDBREAKER — the hand-in program (Node 22, standard library only).
//
// What it does, in order:
//   1. Works out the repository root (the folder this file lives in) and the
//      output folder (MAKEFUN_OUTPUT_DIR outside the grader, /output in it).
//   2. Empties the output folder's *contents* — the folder itself stays,
//      because the grader mounts it and removing it fails.
//   3. Copies game/ and screenshots/ into the output, file by file, in a
//      fixed sorted order, so the run is deterministic.
//   4. Builds /output/dossier.json with buildDossier from the kit's
//      vendor/makefun-game.ts, reading the same game/ and screenshots/.
// No network, no clock, no randomness: run it twice and the bytes match.
import { copyFileSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)));
const OUTPUT_DIR = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? '/output');

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000,
};

function emptyDirectoryContents(dir: string): void {
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(sourceDir: string, targetDir: string): number {
  let copied = 0;
  mkdirSync(targetDir, { recursive: true });
  const entries = readdirSync(sourceDir).sort();
  for (const entry of entries) {
    const source = join(sourceDir, entry);
    const target = join(targetDir, entry);
    const stat = lstatSync(source);
    if (stat.isDirectory()) {
      copied += copyTree(source, target);
    } else if (stat.isFile()) {
      copyFileSync(source, target);
      copied += 1;
    }
    // Anything else (symlinks, sockets) is left out on purpose: the gate
    // only accepts plain files and directories under game/.
  }
  return copied;
}

function main(): void {
  const gameDir = join(REPO_ROOT, 'game');
  const shotsDir = join(REPO_ROOT, 'screenshots');
  if (!lstatSync(gameDir).isDirectory()) throw new Error('VOIDBREAKER: game/ is missing from the repository');
  if (!lstatSync(shotsDir).isDirectory()) throw new Error('VOIDBREAKER: screenshots/ is missing from the repository');

  emptyDirectoryContents(OUTPUT_DIR);
  const gameFiles = copyTree(gameDir, join(OUTPUT_DIR, 'game'));
  const shotFiles = copyTree(shotsDir, join(OUTPUT_DIR, 'screenshots'));
  if (!existsSync(join(OUTPUT_DIR, 'game', 'index.html'))) {
    throw new Error('VOIDBREAKER: game/index.html did not reach the output folder');
  }

  const dossier = buildDossier(REPO_ROOT, DOSSIER_CAPS);
  writeFileSync(join(OUTPUT_DIR, 'dossier.json'), dossier);

  // A short, stable report on stdout: counts only, never a timestamp.
  const lines = [
    `VOIDBREAKER hand-in: ${gameFiles} game files, ${shotFiles} screenshots`,
    `dossier.json: ${dossier.length} bytes`,
    `output: ${OUTPUT_DIR}`,
  ];
  process.stdout.write(`${lines.join('\n')}\n`);
}

main();
