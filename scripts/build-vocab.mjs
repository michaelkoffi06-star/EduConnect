// Écrit public/lecons/chapitre-NN/vocab.json à partir de la page du chapitre (§7 « Vocabulaire »).
//
//   node scripts/build-vocab.mjs <numéro>
//
// À relancer après toute correction d'un tableau de vocabulaire ou tout nouvel audio aNN.mp3,
// puis refaire le paquet (build-chapter-package.mjs refuse un vocab.json qui n'est pas à jour).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { extractVocab, vocabFile } from './lib/vocab.mjs';

const chapterId = Number(process.argv[2]);
if (!Number.isInteger(chapterId) || chapterId < 1) {
  console.error('Usage : node scripts/build-vocab.mjs <numéro>');
  process.exit(1);
}
const folder = `chapitre-${String(chapterId).padStart(2, '0')}`;
const sourceDir = path.resolve(import.meta.dirname, '../public/lecons', folder);

try {
  const vocab = extractVocab(sourceDir, chapterId);
  writeFileSync(path.join(sourceDir, 'vocab.json'), vocabFile(vocab));
  const silent = vocab.words.filter((word) => !word.audio);
  console.log(`${folder} : ${vocab.words.length} mots écrits dans vocab.json, ${vocab.words.length - silent.length} avec audio.`);
  if (silent.length > 0) console.log(`Sans audio : ${silent.map((w) => `${w.id} (${w.term})`).join(', ')}`);
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
