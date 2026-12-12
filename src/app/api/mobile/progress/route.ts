import { NextRequest } from 'next/server';
import { getMobileUser } from '@/lib/user-session';
import { mobileJson, mobilePreflight } from '@/lib/mobile-api';
import { startAttempt, HOUR } from '@/lib/rate-limit';
import { parseProgressReport, readAllProgress, recordProgress } from '@/lib/english-progress';

// Progression d'anglais technique pour l'application Android (jeton Bearer, §7 « API mobile »).
// Mêmes données et mêmes règles que /api/anglais/progression (pages du site) : un élève retrouve
// la même progression sur le site et dans l'application.
// - GET  : progression de tous les chapitres du compte.
// - POST : avancement d'un chapitre { chapter, lessons: [{ lesson, score }], selfCheck,
//          messageWords, challenge }. Le serveur garde le meilleur résultat (un envoi en retard ou
//          en double ne fait jamais reculer) et décide lui-même si une leçon ou le chapitre est terminé.

export async function GET(req: NextRequest) {
  try {
    const user = await getMobileUser(req);
    if (!user) return mobileJson(req, { error: 'Connecte-toi pour retrouver ta progression.' }, 401);
    const chapters = await readAllProgress(user.id);
    return mobileJson(req, { chapters });
  } catch (error) {
    console.error('Erreur lecture progression mobile :', error);
    return mobileJson(req, { error: 'Erreur serveur.' }, 500);
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getMobileUser(req);
    if (!user) return mobileJson(req, { error: 'Connecte-toi pour enregistrer ta progression.' }, 401);

    // L'application regroupe les changements (un envoi au plus toutes les 1,5 s par chapitre) :
    // 300 par heure laisse de la marge. Limite propre au compte, pas à l'IP : l'adresse d'un
    // téléphone change sans cesse sur le réseau mobile. 429 avec en-têtes CORS : l'application réessaiera.
    const { blocked } = await startAttempt(`rl:progression-mobile:${user.id}`, 300, HOUR);
    if (blocked) return mobileJson(req, { error: 'Trop de demandes. Réessaie un peu plus tard.' }, 429);

    const parsed = parseProgressReport(await req.json().catch(() => null));
    if ('error' in parsed) return mobileJson(req, { error: parsed.error }, 400);

    const chapter = await recordProgress(user.id, parsed.chapter, parsed.report);
    return mobileJson(req, { chapter });
  } catch (error) {
    console.error('Erreur enregistrement progression mobile :', error);
    return mobileJson(req, { error: 'Erreur serveur.' }, 500);
  }
}

export function OPTIONS(req: NextRequest) {
  return mobilePreflight(req);
}
