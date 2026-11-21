import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { BUCKET_PRIVATE, correctionKey, extFromMime, getPresignedUploadUrl, MAX_LIBRARY_BYTES } from '@/lib/r2';
import { requireRole } from '@/lib/admin-permissions';

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// POST /api/bleSseD/corrections/presign — URL d'upload direct navigateur → R2 (bucket privé)
// pour le fichier d'un corrigé (voir §7septies et §7quindecies). Identifiant pas encore utilisé,
// taille signée dans l'URL et revérifiée à l'enregistrement du corrigé (§7quatervicies).
export async function POST(req: NextRequest) {
  const denied = await requireRole(req, ['SUPER_ADMIN', 'PEDAGOGIE', 'ADMINISTRATIF']);
  if (denied) return denied;
  try {
    const { correctionId, contentType, size } = await req.json();
    if (!UUID_RE.test(correctionId || '') || !ALLOWED_TYPES.includes(contentType)) {
      return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
    }
    if (!Number.isInteger(size) || size <= 0 || size > MAX_LIBRARY_BYTES) {
      return NextResponse.json({ error: 'Corrigé trop volumineux (10 Mo maximum).' }, { status: 400 });
    }
    if (await prisma.correction.findUnique({ where: { id: correctionId }, select: { id: true } })) {
      return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
    }
    const key = correctionKey(correctionId, extFromMime(contentType));
    const uploadUrl = await getPresignedUploadUrl(BUCKET_PRIVATE, key, contentType, 300, size);
    return NextResponse.json({ uploadUrl, key });
  } catch (error: any) {
    console.error('Erreur présignature corrigé :', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
