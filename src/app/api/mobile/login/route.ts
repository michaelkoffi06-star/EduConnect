import { NextRequest } from 'next/server';
import { prisma } from '@/lib/prisma';
import { verifyPassword } from '@/lib/password';
import { createMobileSessionToken, MOBILE_SESSION_MAX_AGE } from '@/lib/user-auth';
import { normalizeEmail, startUserAttempt } from '@/lib/user-session';
import { mobileJson, mobilePreflight } from '@/lib/mobile-api';

// POST /api/mobile/login — connexion depuis l'application Android : email + mot de passe → jeton Bearer.
// Mêmes règles que /api/compte/connexion : 5 échecs max par IP sur 15 minutes (compteur PARTAGÉ avec la
// connexion du site, pour qu'on ne puisse pas doubler les essais en alternant), email confirmé obligatoire.
// La confirmation d'email se fait sur le site (lien reçu par email), pas dans l'application.
export async function POST(req: NextRequest) {
  try {
    const attempt = await startUserAttempt('compte', req);
    if (attempt.blocked) {
      return mobileJson(req, { error: 'Trop de tentatives. Réessaie dans 15 minutes.' }, 429);
    }

    const body = await req.json().catch(() => ({}));
    const email = normalizeEmail(body?.email);
    const password = body?.password;
    if (!email || typeof password !== 'string' || password.length > 200) {
      return mobileJson(req, { error: 'Email et mot de passe requis.' }, 400);
    }

    const user = await prisma.user.findUnique({
      where: { email },
      select: { id: true, role: true, passwordHash: true, emailVerifiedAt: true, sessionVersion: true },
    });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return mobileJson(req, { error: 'Email ou mot de passe incorrect.' }, 401);
    }
    // Mot de passe correct : cette tentative ne compte pas comme un échec
    await attempt.release();

    if (!user.emailVerifiedAt) {
      return mobileJson(
        req,
        {
          error: "Ton adresse email n'est pas encore confirmée. Clique sur le lien reçu par email (pense à regarder dans les spams).",
          code: 'EMAIL_NOT_VERIFIED',
        },
        403
      );
    }

    const token = await createMobileSessionToken(user);
    return mobileJson(req, {
      token,
      expiresAt: new Date(Date.now() + MOBILE_SESSION_MAX_AGE * 1000).toISOString(),
    });
  } catch (error) {
    console.error('Erreur connexion mobile :', error);
    return mobileJson(req, { error: 'Erreur serveur.' }, 500);
  }
}

export function OPTIONS(req: NextRequest) {
  return mobilePreflight(req);
}
