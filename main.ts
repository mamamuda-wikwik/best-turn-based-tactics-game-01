// EMBERFALL hand-in: copy game/ + screenshots/ to the output directory and
// write dossier.json with the kit's buildDossier, byte for byte as scored.
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const here = dirname(fileURLToPath(import.meta.url));

function pickOutputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  if (fromEnv) return fromEnv;
  try {
    mkdirSync('/output', { recursive: true });
    return '/output';
  } catch {
    return join(tmpdir(), 'emberfall-output');
  }
}

const out = pickOutputDir();
mkdirSync(out, { recursive: true });

for (const part of ['game', 'screenshots']) {
  const src = join(here, part);
  if (!existsSync(src)) throw new Error(`missing ${part}/ beside main.ts`);
  cpSync(src, join(out, part), { recursive: true });
}

const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(out, 'dossier.json'), dossier);
console.log(`emberfall: wrote game/, screenshots/ and dossier.json (${dossier.length} bytes) to ${out}`);
