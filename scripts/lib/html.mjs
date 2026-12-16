// Outils communs aux scripts qui lisent les pages des chapitres (vocab.mjs, speaking.mjs).

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

/** HTML → texte : balises retirées, entités décodées, espaces regroupés. */
export function toText(html) {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&(#\d+|\w+);/g, (entity, name) => {
      if (name.startsWith('#')) return String.fromCodePoint(Number(name.slice(1)));
      if (!(name in ENTITIES)) throw new Error(`Entité HTML inconnue : ${entity} (à ajouter dans scripts/lib/html.mjs).`);
      return ENTITIES[name];
    })
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Leçons de la page : une leçon va de son <div class="lesson" id="lecon-N"> jusqu'au suivant.
 * Renvoie { number, title, body } ; title sans « Leçon N · ».
 */
export function splitLessons(html) {
  const starts = [...html.matchAll(/<div class="lesson" id="lecon-(\d+)"[^>]*>/g)];
  if (starts.length === 0) throw new Error('Aucune leçon trouvée (<div class="lesson" id="lecon-N">).');
  return starts.map((start, index) => {
    const number = Number(start[1]);
    const label = /data-lesson="([^"]*)"/.exec(start[0])?.[1];
    if (!label) throw new Error(`Leçon ${number} : attribut data-lesson manquant.`);
    // « Leçon 1 · Hello, I'm Aya » → « Hello, I'm Aya »
    const title = toText(label).replace(/^Leçon \d+ · /, '');
    return { number, title, body: html.slice(start.index, starts[index + 1]?.index) };
  });
}
