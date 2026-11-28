export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireRole } from '@/lib/admin-permissions';

// GET /api/bleSseD/document-access-logs — les 200 dernières consultations de CNI/CV
// (§7septvicies). SUPER_ADMIN seul : c'est le moyen de contrôler ce que fait le reste de l'équipe.
export async function GET(req: NextRequest) {
  const denied = await requireRole(req, ['SUPER_ADMIN']);
  if (denied) return denied;
  try {
    const logs = await prisma.documentAccessLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    // Le journal n'a pas de relation vers Instructor (il survit à sa suppression) : on retrouve
    // les noms à part ; un instructeur supprimé s'affiche alors comme tel.
    const instructors = await prisma.instructor.findMany({
      where: { id: { in: [...new Set(logs.map((l) => l.instructorId))] } },
      select: { id: true, firstName: true, lastName: true },
    });
    const names = new Map(instructors.map((i) => [i.id, `${i.firstName} ${i.lastName}`]));
    return NextResponse.json({
      logs: logs.map((l) => ({ ...l, instructorName: names.get(l.instructorId) ?? null })),
    });
  } catch (error) {
    console.error('Erreur API Admin journal des consultations (GET):', error);
    return NextResponse.json({ error: 'Erreur serveur' }, { status: 500 });
  }
}
