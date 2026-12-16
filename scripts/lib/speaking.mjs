// Exercices d'oral d'un chapitre, extraits des sections « Speaking practice » de sa page
// (§7 « Studio voix » de la documentation). La page reste la seule source : on n'écrit jamais
// speaking.json à la main.
//
// Ce qu'on lit dans chaque section :
//   <h2>                        titre (« Présente-toi en 30 secondes »)
//   premier <p> après le titre  consigne
//   data-timer="30", sinon « N secondes » dans le titre : durée visée
//   .model <p> + .say data-id   texte du modèle et son audio (null s'il n'est pas encore enregistré)
//   .challenge data-deck="l1"   cartes à tirer, lues dans `var DECKS = {…}` du script de la page
// Une section qui ne suit pas ce format arrête tout avec un message.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { splitLessons, toText } from './html.mjs';

/** Contenu de speaking.json pour le chapitre rangé dans sourceDir. */
export function extractSpeaking(sourceDir, chapterId) {
  const html = readFileSync(path.join(sourceDir, 'index.html'), 'utf8');
  const decks = readDecks(html);

  const exercises = [];
  for (const { number, body } of splitLessons(html)) {
    for (const [section] of body.matchAll(/<section>[\s\S]*?<\/section>/g)) {
      if (!/<div class="eyebrow">[^<]*<span class="n">\d+<\/span>Speaking practice<\/div>/.test(section)) continue;
      exercises.push(parseSection(section, number, sourceDir, decks));
    }
  }
  if (exercises.length === 0) throw new Error('Aucune section « Speaking practice » trouvée.');
  return { chapter: chapterId, exercises };
}

/** Texte exact du fichier speaking.json. */
export function speakingFile(speaking) {
  return `${JSON.stringify(speaking, null, 2)}\n`;
}

function parseSection(section, lesson, sourceDir, decks) {
  const where = `Leçon ${lesson}, « Speaking practice »`;
  const title = toText(/<h2>([\s\S]*?)<\/h2>/.exec(section)?.[1] ?? '');
  const afterTitle = section.slice(section.indexOf('</h2>'));
  const instructions = toText(/<p>([\s\S]*?)<\/p>/.exec(afterTitle)?.[1] ?? '');
  if (!title || !instructions) throw new Error(`${where} : titre (<h2>) ou consigne (<p>) introuvable.`);

  // Durée visée : le chrono de la page s'il y en a un, sinon le titre.
  const seconds = Number(/data-timer="(\d+)"/.exec(section)?.[1] ?? /(\d+) secondes/.exec(title)?.[1]);
  if (!Number.isInteger(seconds) || seconds < 10 || seconds > 60) {
    throw new Error(`${where} : durée introuvable (data-timer="30" ou « 30 secondes » dans le titre).`);
  }

  const modelHtml = /<div class="model"[^>]*>([\s\S]*?)<\/div>\s*<\/section>/.exec(section)?.[1];
  const modelText = toText(/<p>([\s\S]*?)<\/p>/.exec(modelHtml ?? '')?.[1] ?? '');
  const modelId = /<button class="say" data-id="(a\d+)"/.exec(modelHtml ?? '')?.[1];
  if (!modelText || !modelId) throw new Error(`${where} : modèle (<div class="model"> avec <p> et bouton .say) introuvable.`);
  // null : pas encore enregistré. L'application montre alors le texte sans bouton d'écoute.
  const audio = existsSync(path.join(sourceDir, 'audio', `${modelId}.mp3`)) ? `audio/${modelId}.mp3` : null;

  const deckKey = /<div class="challenge" data-deck="(\w+)">/.exec(section)?.[1];
  let cards = [];
  if (deckKey) {
    if (!decks[deckKey]) throw new Error(`${where} : paquet de cartes « ${deckKey} » absent de var DECKS.`);
    cards = decks[deckKey].map((card) => splitCard(card, where));
  }

  return {
    id: `l${lesson}`, // une section d'oral par leçon : l'identifiant relie les enregistrements à l'exercice
    lesson,
    title,
    instructions,
    seconds,
    model: { text: modelText, audio },
    cards,
  };
}

/** `var DECKS = { l1: ["…", …], … };` du script de la page → { l1: [...] }. */
function readDecks(html) {
  const literal = /var DECKS = (\{[\s\S]*?\});/.exec(html)?.[1];
  if (!literal) return {};
  // Objet JavaScript → JSON : on met les clés entre guillemets. On ne l'exécute pas.
  const json = literal.replace(/^(\s*)(\w+):/gm, '$1"$2":');
  try {
    return JSON.parse(json);
  } catch {
    throw new Error('var DECKS illisible : chaque carte doit être une chaîne entre guillemets doubles.');
  }
}

/**
 * Une carte de la page est « phrase anglaise. phrase française. » :
 * « Describe your phone. Décris ton téléphone. » → { en: 'Describe your phone.', fr: 'Décris ton téléphone.' }
 */
function splitCard(card, where) {
  const parts = card.trim().split(/(?<=[.?!])\s+(?=[A-ZÀ-Ý])/);
  if (parts.length !== 2) throw new Error(`${where} : carte à couper en anglais + français impossible : « ${card} »`);
  return { en: parts[0], fr: parts[1] };
}
