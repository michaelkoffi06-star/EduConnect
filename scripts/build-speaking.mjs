// Écrit public/lecons/chapitre-NN/speaking.json à partir de la page du chapitre (§7 « Studio voix »).
//
//   node scripts/build-speaking.mjs <numéro>
//
// À relancer après toute correction d'une section « Speaking practice », des cartes (var DECKS)
// ou tout nouvel audio de modèle, puis refaire le paquet (build-chapter-package.mjs refuse un
// speaking.json qui n'est pas à jour).
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { extractSpeaking, speakingFile } from './lib/speaking.mjs';

const chapterId = Number(process.argv[2]);
if (!Number.isInteger(chapterId) || chapterId < 1) {
  console.error('Usage : node scripts/build-speaking.mjs <numéro>');
  process.exit(1);
}
const folder = `chapitre-${String(chapterId).padStart(2, '0')}`;
const sourceDir = path.resolve(import.meta.dirname, '../public/lecons', folder);

try {
  const speaking = extractSpeaking(sourceDir, chapterId);
  writeFileSync(path.join(sourceDir, 'speaking.json'), speakingFile(speaking));
  for (const exercise of speaking.exercises) {
    const audio = exercise.model.audio ? 'modèle audio' : 'modèle SANS audio';
    console.log(`${folder} · leçon ${exercise.lesson} : « ${exercise.title} », ${exercise.seconds} s, ${exercise.cards.length} cartes, ${audio}`);
  }
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
