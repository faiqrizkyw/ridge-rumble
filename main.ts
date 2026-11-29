// Ridge Rumble — the entry program (Node 22, standard library only).
// It hands the game in: it copies this repository's game/ and
// screenshots/ folders to /output and writes /output/dossier.json,
// the summary the judge reads, with the vendored make.fun library.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in
// for /output, so a local check is:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The scorer's caps for this bounty: game/ stays plain files under
// 993 entries and 48 MiB, screenshots/ holds at most 4 images of at
// most 256 KiB each, and the dossier text is capped at 160 KiB.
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

// A quick local pre-check with plain words, so a bad entry fails here
// with a readable reason instead of inside the grader's sandbox.
function precheck(): string[] {
  const problems: string[] = [];
  const gameDir = join(here, 'game');
  if (!existsSync(join(gameDir, 'index.html'))) {
    problems.push('game/index.html is missing');
  }
  const shotsDir = join(here, 'screenshots');
  if (!existsSync(shotsDir)) {
    problems.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length < 3 || shots.length > 4) {
      problems.push(`screenshots/ holds ${shots.length} images, need 3 or 4`);
    }
    for (const name of shots) {
      const size = statSync(join(shotsDir, name)).size;
      if (size > 262144) problems.push(`screenshots/${name} is ${size} bytes (max 262144)`);
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        problems.push(`screenshots/${name} has a name the gate rejects`);
      }
    }
  }
  return problems;
}

const problems = precheck();
if (problems.length > 0) fail(`refused before copying:\n  ${problems.join('\n  ')}`);

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (err instanceof DossierError) {
    fail(`no dossier.json written: ${err.message}`);
  }
  throw err;
}

console.log('main.ts: wrote game/, screenshots/ and dossier.json to ' + out);
