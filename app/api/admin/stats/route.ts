import { requireAdmin, bookingFilter } from '@/lib/auth';
import { db } from '@/lib/db';
import { fail, json } from '@/lib/http';

export const dynamic = 'force-dynamic';

type SportBreakdown = {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
};

function emptySport(): SportBreakdown {
  return { total: 0, pending: 0, approved: 0, rejected: 0 };
}

export async function GET() {
  const a = await requireAdmin();
  if (!a) return fail('Unauthorized', 401);
  const f = bookingFilter(a);

  const [grouped, checkins, recent, event] = await Promise.all([
    db.booking.groupBy({
      by: ['sport', 'status'],
      where: f,
      _count: { _all: true },
      _sum: { amount: true },
    }),
    db.booking.count({ where: { ...f, checkedInAt: { not: null } } }),
    db.booking.findMany({
      where: f,
      orderBy: { createdAt: 'desc' },
      take: 8,
      select: {
        id: true,
        reference: true,
        teamName: true,
        collegeName: true,
        sport: true,
        status: true,
        amount: true,
        utr: true,
        createdAt: true,
        checkedInAt: true,
      },
    }),
    db.eventSettings.findUnique({ where: { id: 'current' } }),
  ]);

  let total = 0;
  let pending = 0;
  let approved = 0;
  let rejected = 0;
  let revenue = 0;
  let pendingRevenue = 0;

  const bySport: Record<'CRICKET' | 'FOOTBALL', SportBreakdown> = {
    CRICKET: emptySport(),
    FOOTBALL: emptySport(),
  };

  for (const g of grouped) {
    const c = g._count._all;
    const sum = g._sum.amount || 0;
    const sportBucket = bySport[g.sport];
    total += c;
    sportBucket.total += c;

    if (g.status === 'PENDING') {
      pending += c;
      pendingRevenue += sum;
      sportBucket.pending += c;
    } else if (g.status === 'APPROVED') {
      approved += c;
      revenue += sum;
      sportBucket.approved += c;
    } else if (g.status === 'REJECTED') {
      rejected += c;
      sportBucket.rejected += c;
    }
  }

  return json({
    total,
    pending,
    approved,
    rejected,
    checkins,
    revenue,
    pendingRevenue,
    bySport,
    limits: {
      CRICKET: event?.cricketLimit ?? null,
      FOOTBALL: event?.footballLimit ?? null,
    },
    registrationOpen: event?.registrationOpen ?? true,
    recent,
    serverTime: new Date().toISOString(),
  });
}
