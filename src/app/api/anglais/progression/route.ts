import { NextRequest, NextResponse } from 'next/server';
import { getCurrentUser, unauthorized } from '@/lib/user-session';
import { rateLimit, HOUR } from '@/lib/rate-limit';
import { parseProgressReport, readAllProgress, recordProgress } from '@/lib/english-progress';

// Progression d'anglais technique du compte connecté (§7duovicies).
// - GET  : progression de tous les chapitres (page /anglais-technique, et page du chapitre pour
//          savoir si l'apprenant est connecté). 401 si personne n'est connecté.
// - POST : la page d'un chapitre envoie l'avancement de l'apprenant ; le serveur garde le meilleur
//          résultat et décide lui-même si une leçon ou le chapitre est terminé.

export async function GET(req: NextRequest) {
  const user = await getCurrentUser(req);
  if (!user) return unauthorized();
  try {
    const chapters = await readAllProgress(user.id);
    return NextResponse.json({ chapters }, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    console.error('Erreur lecture progression anglais :', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const user = await getCurrentUser(req);
  if (!user) return unauthorized();

  // La page envoie au plus un avancement toutes les 1,5 s : 300 par heure laisse de la marge.
  // Limite propre au compte (et à l'IP) : une classe derrière la même connexion ne la partage pas.
  const limited = await rateLimit(req, `progression-anglais:${user.id}`, 300, HOUR);
  if (limited) return limited;

  try {
    const parsed = parseProgressReport(await req.json().catch(() => null));
    if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
    const progress = await recordProgress(user.id, parsed.chapter, parsed.report);
    return NextResponse.json({ chapter: progress });
  } catch (error) {
    console.error('Erreur enregistrement progression anglais :', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
