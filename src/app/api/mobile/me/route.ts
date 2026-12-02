import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getMobileUser } from '@/lib/user-session';
import { mobileJson, mobilePreflight } from '@/lib/mobile-api';

// GET /api/mobile/me — compte de l'application (jeton Bearer) et abonnements actifs aux manuels.
// 401 : jeton absent, invalide, expiré, ou révoqué (mot de passe changé, compte supprimé) :
// l'application efface alors son jeton et repasse en mode « sans compte ».
export async function GET(req: NextRequest) {
  try {
    const user = await getMobileUser(req);
    if (!user) return mobileJson(req, { error: 'Connecte-toi pour accéder à ce contenu.' }, 401);

    // Abonnement actif = validé par l'équipe et pas encore terminé (même règle que la tâche planifiée)
    const subscriptions = await prisma.englishSubscription.findMany({
      where: { userId: user.id, status: 'ACTIVE', endsAt: { gt: new Date() } },
      select: { manual: true, plan: true, endsAt: true },
      orderBy: { endsAt: 'desc' },
    });

    return mobileJson(req, {
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
      },
      subscriptions: subscriptions.map((s) => ({ manual: s.manual, plan: s.plan, endsAt: s.endsAt?.toISOString() ?? null })),
    });
  } catch (error) {
    console.error('Erreur compte mobile :', error);
    return mobileJson(req, { error: 'Erreur serveur.' }, 500);
  }
}

export function OPTIONS(req: NextRequest) {
  return mobilePreflight(req);
}
