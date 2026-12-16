// Fabrique le paquet d'un chapitre pour l'application Android et l'envoie sur R2 (§7 « Paquets de chapitres »).
//
//   node --env-file=.env scripts/build-chapter-package.mjs <numéro> [--dry-run]
//
// 1. Zippe public/lecons/chapitre-NN/ : index.html, audio/*.mp3, fonts/*, img/*.webp
//    (illustrations de la page), vocab.json (écrit par build-vocab.mjs), speaking.json (écrit par
//    build-speaking.mjs), tous deux vérifiés ici, et plus tard images/*.webp (vocabulaire). Les .aac / .m4a (fichiers de travail) sont ignorés.
// 2. Calcule l'empreinte SHA-256 du zip. Le zip est REPRODUCTIBLE (fichiers triés, date fixe) :
//    même contenu = même empreinte. Si elle n'a pas changé depuis la dernière fois, on s'arrête.
// 3. Sinon : version + 1, envoi sur le bucket PRIVÉ sous chapters/chapitre-NN/vN.zip (une clé par
//    version, jamais écrasée), puis mise à jour du manifeste src/data/mobile-chapters.json.
// Il faut ensuite committer le manifeste et déployer le site : l'API lit le manifeste du déploiement.
//
// --dry-run : fabrique et vérifie le zip, affiche le résultat, sans rien envoyer ni écrire.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { zipSync } from 'fflate';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';
import { extractSpeaking, speakingFile } from './lib/speaking.mjs';
import { extractVocab, vocabFile } from './lib/vocab.mjs';

const root = path.resolve(import.meta.dirname, '..');
const manifestPath = path.join(root, 'src/data/mobile-chapters.json');

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const chapterId = Number(args.find((a) => !a.startsWith('--')));
if (!Number.isInteger(chapterId) || chapterId < 1) {
  console.error('Usage : node --env-file=.env scripts/build-chapter-package.mjs <numéro> [--dry-run]');
  process.exit(1);
}
const folder = `chapitre-${String(chapterId).padStart(2, '0')}`;
const sourceDir = path.join(root, 'public/lecons', folder);

// --- 1. Liste des fichiers du paquet ---

function filesIn(dir, keep) {
  const full = path.join(sourceDir, dir);
  if (!existsSync(full)) return [];
  return readdirSync(full)
    .filter((name) => statSync(path.join(full, name)).isFile() && keep(name))
    .map((name) => `${dir}/${name}`);
}

if (!existsSync(path.join(sourceDir, 'index.html'))) fail(`Introuvable : ${sourceDir}/index.html`);
const fonts = filesIn('fonts', () => true);
if (fonts.length === 0) fail(`Introuvable : ${sourceDir}/fonts/ (polices de la page, indispensables hors connexion)`);

// vocab.json et speaking.json doivent correspondre à la page et aux audios d'aujourd'hui.
checkGenerated('vocab.json', () => vocabFile(extractVocab(sourceDir, chapterId)), 'build-vocab.mjs');
checkGenerated('speaking.json', () => speakingFile(extractSpeaking(sourceDir, chapterId)), 'build-speaking.mjs');

function checkGenerated(name, expected, script) {
  let content;
  try {
    content = expected();
  } catch (error) {
    fail(error.message);
  }
  const file = path.join(sourceDir, name);
  if (!existsSync(file) || readFileSync(file, 'utf8') !== content) {
    fail(`${name} absent ou pas à jour : lancer d'abord node scripts/${script} ${chapterId}`);
  }
}

const files = [
  'index.html',
  'vocab.json',
  'speaking.json',
  ...filesIn('audio', (n) => n.endsWith('.mp3')),
  ...fonts,
  ...filesIn('img', (n) => n.endsWith('.webp')),
  ...filesIn('images', (n) => n.endsWith('.webp')),
].sort(); // ordre fixe : le zip ne dépend pas de l'ordre de lecture du disque

// --- 2. Zip reproductible ---

// Date fixe pour tous les fichiers (la date de modification sur le disque changerait l'empreinte).
const FIXED_DATE = new Date('2026-01-01T00:00:00Z');
// Déjà compressés (mp3, woff2, webp) : stockés tels quels (niveau 0), plus rapide à ouvrir sur le téléphone.
const STORED = /\.(mp3|woff2|webp)$/;

const entries = {};
for (const file of files) {
  entries[file] = [readFileSync(path.join(sourceDir, file)), { level: STORED.test(file) ? 0 : 9, mtime: FIXED_DATE }];
}
const zip = zipSync(entries);
const sha256 = createHash('sha256').update(zip).digest('hex');
const size = zip.byteLength;

const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const previous = manifest.chapters.find((c) => c.id === chapterId);

console.log(`${folder} : ${files.length} fichiers, ${(size / 1024 / 1024).toFixed(2)} Mo, sha256 ${sha256}`);

if (previous?.sha256 === sha256) {
  console.log(`Contenu inchangé : la version ${previous.version} reste en place, rien à envoyer.`);
  process.exit(0);
}

const version = (previous?.version ?? 0) + 1;
const key = `chapters/${folder}/v${version}.zip`;

if (dryRun) {
  console.log(`--dry-run : serait envoyé comme version ${version} (${key}). Rien n'a été modifié.`);
  process.exit(0);
}

// --- 3. Envoi sur R2 (bucket privé) puis manifeste ---

for (const name of ['R2_ACCOUNT_ID', 'R2_ACCESS_KEY_ID', 'R2_SECRET_ACCESS_KEY', 'R2_BUCKET_PRIVATE']) {
  if (!process.env[name]) fail(`Variable manquante : ${name} (lancer avec node --env-file=.env)`);
}
const r2 = new S3Client({
  region: 'auto',
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: { accessKeyId: process.env.R2_ACCESS_KEY_ID, secretAccessKey: process.env.R2_SECRET_ACCESS_KEY },
});
await r2.send(new PutObjectCommand({
  Bucket: process.env.R2_BUCKET_PRIVATE,
  Key: key,
  Body: zip,
  ContentType: 'application/zip',
  // La clé change à chaque version : le fichier d'une clé ne change jamais, il peut être gardé en cache.
  CacheControl: 'private, max-age=31536000, immutable',
}));

const entry = { id: chapterId, version, key, size, sha256 };
manifest.chapters = [...manifest.chapters.filter((c) => c.id !== chapterId), entry].sort((a, b) => a.id - b.id);
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);

console.log(`Envoyé : ${key} (version ${version}). Manifeste mis à jour : src/data/mobile-chapters.json`);
console.log('À faire : committer le manifeste puis déployer le site.');

function fail(message) {
  console.error(message);
  process.exit(1);
}
