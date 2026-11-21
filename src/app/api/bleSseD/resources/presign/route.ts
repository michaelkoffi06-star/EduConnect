import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  getPresignedUploadUrl,
  extFromMime,
  resourceKey,
  BUCKET_PHOTOS,
  MAX_LIBRARY_BYTES,
} from '@/lib/r2';
import { requireRole } from '@/lib/admin-permissions';

const ALLOWED_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// POST /api/bleSseD/resources/presign — protégé par le middleware (voir §7bis)
// Comme pour les envois publics (§7sedecies) : identifiant au format UUID et pas encore utilisé
// (impossible d'écraser le fichier d'une ressource existante), taille signée dans l'URL et
// revérifiée à la création de la ressource (§7quatervicies).
export async function POST(req: NextRequest) {
  const denied = await requireRole(req, ['SUPER_ADMIN', 'PEDAGOGIE', 'ADMINISTRATIF']);
  if (denied) return denied;
  try {
    const { resourceId, contentType, size } = await req.json();

    if (!UUID_RE.test(resourceId || '') || !ALLOWED_TYPES.includes(contentType)) {
      return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
    }
    if (!Number.isInteger(size) || size <= 0 || size > MAX_LIBRARY_BYTES) {
      return NextResponse.json({ error: 'Fichier trop volumineux (10 Mo maximum).' }, { status: 400 });
    }
    if (await prisma.resource.findUnique({ where: { id: resourceId }, select: { id: true } })) {
      return NextResponse.json({ error: 'Requête invalide.' }, { status: 400 });
    }

    const key = resourceKey(resourceId, extFromMime(contentType));
    const uploadUrl = await getPresignedUploadUrl(BUCKET_PHOTOS, key, contentType, 300, size);

    return NextResponse.json({ uploadUrl, key }, { status: 200 });
  } catch (error: any) {
    console.error('Erreur présignature ressource :', error);
    return NextResponse.json({ error: 'Erreur serveur.' }, { status: 500 });
  }
}
