// Vocabulaire d'un chapitre, extrait des tableaux <table class="vocab"> de sa page (§7 « Vocabulaire »).
// La page reste la seule source : on n'écrit jamais vocab.json à la main.
//
// Format attendu d'une ligne (celui des chapitres) :
//   <tr><td class="term">…<button class="say" data-id="a01" …></button>first name…</td><td>prénom</td><td class="ex">My first…</td></tr>
// Une ligne qui ne suit pas ce format arrête tout avec un message : mieux vaut une erreur ici
// qu'un mot manquant dans l'application.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

/** Contenu de vocab.json pour le chapitre rangé dans sourceDir. */
export function extractVocab(sourceDir, chapterId) {
  const html = readFileSync(path.join(sourceDir, 'index.html'), 'utf8');

  // Une leçon va de son <div class="lesson" id="lecon-N"> jusqu'au suivant.
  const starts = [...html.matchAll(/<div class="lesson" id="lecon-(\d+)"[^>]*>/g)];
  if (starts.length === 0) throw new Error('Aucune leçon trouvée (<div class="lesson" id="lecon-N">).');

  const lessons = [];
  const words = [];
  starts.forEach((start, index) => {
    const number = Number(start[1]);
    const label = /data-lesson="([^"]*)"/.exec(start[0])?.[1];
    if (!label) throw new Error(`Leçon ${number} : attribut data-lesson manquant.`);
    // « Leçon 1 · Hello, I'm Aya » → « Hello, I'm Aya »
    lessons.push({ number, title: toText(label).replace(/^Leçon \d+ · /, '') });

    const body = html.slice(start.index, starts[index + 1]?.index);
    for (const [, table] of body.matchAll(/<table class="vocab">([\s\S]*?)<\/table>/g)) {
      const tbody = /<tbody>([\s\S]*?)<\/tbody>/.exec(table)?.[1] ?? '';
      for (const [, row] of tbody.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/g)) words.push(parseRow(row, number, sourceDir));
    }
  });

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

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** HTML → texte : balises retirées, entités décodées, espaces regroupés. */
function toText(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&(#\d+|\w+);/g, (entity, name) => {
      if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)));
      if (!(name in ENTITIES)) throw new Error(`Entité HTML inconnue : ${entity} (à ajouter dans scripts/lib/vocab.mjs).`);
      return ENTITIES[name];
    })
    .replace(/\s+/g, ' ')
    .trim();
}
