import { NextRequest, NextResponse } from 'next/server';

// Outils communs aux routes /api/mobile/** (application Android EduConnect, §7 « API mobile »).
//
// CORS : l'application affiche ses écrans depuis l'origine https://localhost (Capacitor sur Android).
// Pour le navigateur du téléphone, appeler educonnect-ci.org depuis cette origine est une requête
// « cross-origin » : le site doit l'autoriser explicitement dans ses réponses, sinon l'application
// ne peut pas lire la réponse. On n'autorise que l'origine de l'application (et le serveur de
// développement Vite en local), sans cookies (credentials) : l'application s'identifie par un jeton
// Bearer, jamais par le cookie du site.

const MOBILE_ORIGINS = new Set<string>([
  'https://localhost', // application Android (Capacitor)
  ...(process.env.NODE_ENV === 'production' ? [] : ['http://localhost:5173']), // npm run dev de l'application
]);

function corsHeaders(req: NextRequest): Record<string, string> {
  const origin = req.headers.get('origin');
  const headers: Record<string, string> = { Vary: 'Origin' };
  if (origin && MOBILE_ORIGINS.has(origin)) {
    headers['Access-Control-Allow-Origin'] = origin;
    headers['Access-Control-Allow-Headers'] = 'Authorization, Content-Type';
    headers['Access-Control-Allow-Methods'] = 'GET, POST, OPTIONS';
    headers['Access-Control-Max-Age'] = '600'; // le navigateur garde la réponse « preflight » 10 minutes
  }
  return headers;
}

// Réponse JSON d'une route mobile : en-têtes CORS, jamais mise en cache (données d'un compte)
export function mobileJson(req: NextRequest, body: unknown, status = 200): NextResponse {
  return NextResponse.json(body, {
    status,
    headers: { ...corsHeaders(req), 'Cache-Control': 'no-store' },
  });
}

// Requête « preflight » (OPTIONS) : le navigateur demande la permission avant un POST JSON
// ou une requête avec l'en-tête Authorization.
export function mobilePreflight(req: NextRequest): NextResponse {
  return new NextResponse(null, { status: 204, headers: corsHeaders(req) });
}
