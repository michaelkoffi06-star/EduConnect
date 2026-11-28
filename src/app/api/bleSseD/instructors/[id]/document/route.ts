import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { getFromR2, BUCKET_PRIVATE, privateKey } from '@/lib/r2';
import { requireRole } from '@/lib/admin-permissions';
import { clientIp } from '@/lib/rate-limit';

// Types acceptés pour une CNI ou un CV. Tout autre type annoncé par le stockage est servi en
// téléchargement neutre : un fichier HTML ou SVG déguisé ne doit jamais s'exécuter dans le
// navigateur d'un membre de l'équipe, sur l'adresse du site (§7septvicies).
const SAFE_TYPES = new Set(['application/pdf', 'image/jpeg', 'image/png', 'image/webp']);

// Protégée par le middleware (voir §7bis de la doc) : /api/bleSseD/** exige une session admin valide.
// Chaque ouverture est inscrite dans DocumentAccessLog (qui, quoi, quand, depuis quelle IP).
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const denied = await requireRole(request, ['SUPER_ADMIN', 'PEDAGOGIE']);
  if (denied) return denied;

  const { id } = await params;
  const type = request.nextUrl.searchParams.get('type');

  if (type !== 'cni' && type !== 'cv') {
    return NextResponse.json({ error: 'Type de document invalide (attendu : cni ou cv).' }, { status: 400 });
  }

  const instructor = await prisma.instructor.findUnique({ where: { id } });
  if (!instructor) {
    return NextResponse.json({ error: 'Instructeur introuvable.' }, { status: 404 });
  }

  const fileName = type === 'cni' ? instructor.cniUrl : instructor.cvUrl;
  if (!fileName) {
    return NextResponse.json({ error: "Ce document n'a pas été fourni." }, { status: 404 });
  }

  const ext = fileName.split('.').pop() || '';
  const key = privateKey(id, type, ext);
  const result = await getFromR2(BUCKET_PRIVATE, key);

  if (!result) {
    return NextResponse.json({ error: 'Fichier introuvable sur le stockage.' }, { status: 404 });
  }

  // Journal AVANT de servir le fichier : si l'écriture échoue, le document n'est pas montré
  // (pas de consultation sans trace). requireRole() a déjà vérifié que ce compte existe.
  const adminId = request.headers.get('x-admin-id')!;
  try {
    const admin = await prisma.adminUser.findUniqueOrThrow({
      where: { id: adminId },
      select: { username: true, role: true },
    });
    await prisma.documentAccessLog.create({
      data: {
        adminId,
        adminUsername: admin.username,
        adminRole: admin.role,
        instructorId: id,
        documentType: type,
        ip: clientIp(request),
      },
    });
  } catch (error) {
    console.error('Journal des consultations CNI/CV : écriture impossible', error);
    return NextResponse.json({ error: 'Consultation impossible pour le moment. Réessaie.' }, { status: 503 });
  }

  const declared = result.contentType || (fileName.endsWith('.pdf') ? 'application/pdf' : 'image/jpeg');
  const safe = SAFE_TYPES.has(declared);
  // Nom de fichier réduit à des caractères sans risque pour l'en-tête (guillemets, retours à la ligne…)
  const safeName = fileName.replace(/[^\w.-]/g, '_');

  return new NextResponse(new Uint8Array(result.buffer), {
    headers: {
      'Content-Type': safe ? declared : 'application/octet-stream',
      'Content-Disposition': `${safe ? 'inline' : 'attachment'}; filename="${safeName}"`,
      // Document d'identité : aucune copie dans le cache du navigateur ni d'un intermédiaire
      'Cache-Control': 'no-store, private',
      // Le navigateur doit croire le Content-Type, sans « deviner » un autre type
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
