// Vocabulaire d'un chapitre, extrait des tableaux <table class="vocab"> de sa page (§7 « Vocabulaire »).
// La page reste la seule source : on n'écrit jamais vocab.json à la main.
//
// Format attendu d'une ligne (celui des chapitres) :
//   <tr><td class="term">…<button class="say" data-id="a01" …></button>first name…</td><td>prénom</td><td class="ex">My first…</td></tr>
// Une ligne qui ne suit pas ce format arrête tout avec un message : mieux vaut une erreur ici
// qu'un mot manquant dans l'application.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { splitLessons, toText } from './html.mjs';

/** Contenu de vocab.json pour le chapitre rangé dans sourceDir. */
export function extractVocab(sourceDir, chapterId) {
  const html = readFileSync(path.join(sourceDir, 'index.html'), 'utf8');

  const lessons = [];
  const words = [];
  for (const { number, title, body } of splitLessons(html)) {
    lessons.push({ number, title });
    for (const [, table] of body.matchAll(/<table class="vocab">([\s\S]*?)<\/table>/g)) {
      const tbody = /<tbody>([\s\S]*?)<\/tbody>/.exec(table)?.[1] ?? '';
      for (const [, row] of tbody.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) words.push(parseRow(row, number, sourceDir));
    }
  }

  if (words.length === 0) throw new Error('Aucun mot trouvé (<table class="vocab">).');
  const ids = new Set();
  for (const { id } of words) {
    // L'identifiant relie le mot aux révisions de l'élève : deux mots ne peuvent pas le partager.
    if (ids.has(id)) throw new Error(`Identifiant en double : ${id}.`);
    ids.add(id);
  }
  return { chapter: chapterId, lessons, words };
}

/** Texte exact du fichier vocab.json. */
export function vocabFile(vocab) {
  return `${JSON.stringify(vocab, null, 2)}\n`;
}

function parseRow(row, lesson, sourceDir) {
  const cells = [...row.matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((match) => match[1]);
  const id = /<button class="say" data-id="(a\d+)"/.exec(cells[0] ?? '')?.[1];
  const [term, fr, example] = cells.map(toText);
  if (cells.length !== 3 || !id || !term || !fr || !example) {
    throw new Error(`Leçon ${lesson} : ligne de vocabulaire illisible :\n${row}`);
  }
  // null : pas encore enregistré. L'application n'affiche alors pas de bouton d'écoute.
  const audio = existsSync(path.join(sourceDir, 'audio', `${id}.mp3`)) ? `audio/${id}.mp3` : null;
  return { id, lesson, term, fr, example, audio };
}
