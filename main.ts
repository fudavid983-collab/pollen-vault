import { cpSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const output = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? (process.platform === 'win32' ? join(repo, 'out') : '/output'));
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1000
};

for (const folder of ['game', 'screenshots']) {
  const source = join(repo, folder);
  const relationship = relative(source, output);
  if (!isAbsolute(relationship) && relationship !== '..' && !relationship.startsWith('..' + sep)) {
    throw new Error('Build outside the game and screenshot source directories.');
  }
}
if (relative(repo, output) === '') throw new Error('Build into a separate output directory.');

const screenshots = readdirSync(join(repo, 'screenshots')).filter(name => !name.startsWith('.'));
if (screenshots.length < 3 || screenshots.length > 4) throw new Error('The dossier needs three or four screenshots.');

function copyTree(source: string, destination: string) {
  mkdirSync(destination, { recursive: true });
  const names = readdirSync(source).filter(name => !name.startsWith('.')).sort();
  for (const existing of readdirSync(destination)) {
    if (!names.includes(existing)) throw new Error(`Output contains an unexpected file: ${join(destination, existing)}. Use an empty directory.`);
  }
  for (const name of names) {
    const input = join(source, name);
    const outputFile = join(destination, name);
    const stat = lstatSync(input);
    if (stat.isDirectory()) copyTree(input, outputFile);
    else if (stat.isFile()) cpSync(input, outputFile);
    else throw new Error(`Expected a plain file or directory at ${input}.`);
  }
}

copyTree(join(repo, 'game'), join(output, 'game'));
copyTree(join(repo, 'screenshots'), join(output, 'screenshots'));
const dossier = buildDossier(output, caps);
if (dossier.length > 1572864) throw new Error('The dossier exceeds 1.5 MiB.');
writeFileSync(join(output, 'dossier.json'), dossier);
console.log(`Pollen Vault built at ${output} (${dossier.length} dossier bytes)`);
