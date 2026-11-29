/**
 * main.ts — TUMBLEWORKS hand-in program.
 *
 * One job: copy this repository's game/ and screenshots/ into the output
 * directory and write the dossier.json the kit's library builds from them.
 * Node 22, standard library only, no network.
 *
 * Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output; with
 * neither set, ./out is used so the program can be run by hand.
 */

import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)));

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv && fromEnv.trim().length > 0) return resolve(fromEnv);
  return '/output';
}

/** Copy a directory tree of plain files, refusing symlinks outright. */
function copyTree(src: string, dest: string, label: string): number {
  if (!existsSync(src)) throw new Error(`main.ts: ${label} is missing: ${src}`);
  if (!statSync(src).isDirectory()) throw new Error(`main.ts: ${label} is not a directory: ${src}`);
  let copied = 0;
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const from = join(dir, name);
      const st = statSync(from);
      if (st.isSymbolicLink()) throw new Error(`main.ts: refusing symlink in ${label}: ${from}`);
      if (st.isDirectory()) {
        walk(from);
        continue;
      }
      if (!st.isFile()) throw new Error(`main.ts: not a plain file in ${label}: ${from}`);
      const rel = from.slice(src.length + 1);
      const to = join(dest, rel);
      mkdirSync(dirname(to), { recursive: true });
      cpSync(from, to);
      copied++;
    }
  };
  walk(src);
  return copied;
}

function main(): void {
  const out = outputDir();
  mkdirSync(out, { recursive: true });

  // Start clean so a stale file from an earlier run can never leak in.
  for (const name of ['game', 'screenshots']) {
    const target = join(out, name);
    if (existsSync(target)) rmSync(target, { recursive: true, force: true });
  }
  const dossierPath = join(out, 'dossier.json');
  if (existsSync(dossierPath)) rmSync(dossierPath, { force: true });

  const gameFiles = copyTree(join(REPO_ROOT, 'game'), join(out, 'game'), 'game/');
  const shotFiles = copyTree(join(REPO_ROOT, 'screenshots'), join(out, 'screenshots'), 'screenshots/');

  const caps = {
    text_max_bytes: 163840,
    screenshots: { max: 4, max_bytes: 262144 },
    game_max_files: 993,
    game_max_bytes: 48 * 1024 * 1024,
    game_path_max_bytes: 1000,
  };
  const dossier = buildDossier(out, caps);
  writeFileSync(dossierPath, dossier);

  // The gate rejects a dossier past 1.5 MiB; fail loudly here instead of
  // handing in an entry the scorer will refuse.
  const DOSSIER_MAX_BYTES = 1536 * 1024;
  if (dossier.length > DOSSIER_MAX_BYTES) {
    throw new Error(
      `main.ts: dossier.json ${dossier.length} bytes, over the ${DOSSIER_MAX_BYTES} a dossier may hold`,
    );
  }

  console.log(
    `main.ts: handed in ${gameFiles} game files and ${shotFiles} screenshots, ` +
      `dossier.json ${dossier.length} bytes -> ${out}`,
  );
}

main();
