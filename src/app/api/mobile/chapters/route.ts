import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getMobileUser } from '@/lib/user-session';
import { mobileJson, mobilePreflight } from '@/lib/mobile-api';
import { clientIp, startAttempt, HOUR } from '@/lib/rate-limit';
import { BUCKET_PRIVATE, getPresignedReadUrl } from '@/lib/r2';
import { CHAPTERS } from '@/lib/english-chapters';
import manifest from '@/data/mobile-chapters.json';

// GET /api/mobile/chapters — liste des chapitres téléchargeables par l'application Android.
//
// Le manifeste (src/data/mobile-chapters.json) est écrit par scripts/build-chapter-package.mjs :
// version, taille et empreinte SHA-256 du paquet (zip) de chaque chapitre, rangé dans le bucket PRIVÉ.
// Titre, niveau, leçons et accès (gratuit ou pro) viennent de CHAPTERS : une seule source de vérité.
//
// Sans jeton (ou jeton invalide), la route répond quand même : les chapitres gratuits se
// téléchargent sans compte. Chaque chapitre accessible reçoit une URL signée valable 15 minutes ;
// un chapitre pro sans abonnement actif est renvoyé « verrouillé », sans URL.

const URL_TTL_SECONDS = 15 * 60;

interface PackageEntry {
  id: number;
  version: number;
  key: string;
  size: number;
  sha256: string;
}

export async function GET(req: NextRequest) {
  try {
    // Chaque réponse fabrique des URL signées : limite large par IP (l'application appelle
    // cette route à l'ouverture de l'écran Chapitres). Réponse 429 avec les en-têtes CORS.
    const { blocked } = await startAttempt(`rl:mobile-chapters:${clientIp(req)}`, 120, HOUR);
    if (blocked) return mobileJson(req, { error: 'Trop de demandes. Réessaie un peu plus tard.' }, 429);

    const packages = (manifest.chapters as PackageEntry[]).filter((p) => CHAPTERS.some((c) => c.number === p.id && c.href));

    // Abonnement actif = validé et pas terminé (même règle que /api/mobile/me). Pour l'instant,
    // tout abonnement actif ouvre les chapitres pro ; à préciser par manuel quand ils existeront.
    let hasSubscription = false;
    if (packages.some((p) => !CHAPTERS.find((c) => c.number === p.id)?.free)) {
      const user = await getMobileUser(req);
      hasSubscription = !!user && (await prisma.englishSubscription.count({
        where: { userId: user.id, status: 'ACTIVE', endsAt: { gt: new Date() } },
      })) > 0;
    }

    const chapters = await Promise.all(packages.map(async (p) => {
      const info = CHAPTERS.find((c) => c.number === p.id)!;
      const locked = !info.free && !hasSubscription;
      return {
        id: p.id,
        title: info.title,
        subtitle: info.subtitle,
        level: info.level,
        lessons: info.lessons.map((l) => ({ number: l.number, title: l.title, maxScore: l.maxScore })),
        access: info.free ? 'free' : 'pro',
        version: p.version,
        size: p.size,
        sha256: p.sha256,
        locked,
        downloadUrl: locked ? null : await getPresignedReadUrl(BUCKET_PRIVATE, p.key, URL_TTL_SECONDS),
      };
    }));

    return mobileJson(req, { chapters, urlExpiresIn: URL_TTL_SECONDS });
  } catch (error) {
    console.error('Erreur liste des chapitres mobile :', error);
    return mobileJson(req, { error: 'Erreur serveur.' }, 500);
  }
}

export function OPTIONS(req: NextRequest) {
  return mobilePreflight(req);
}
