import { NextRequest } from 'next/server';
import { requireAdmin, bookingFilter } from '@/lib/auth';
import { db } from '@/lib/db';
import { json, fail } from '@/lib/http';
import type { Sport, BookingStatus } from '@prisma/client';

export async function GET(req: NextRequest) {
  const a = await requireAdmin();
  if (!a) return fail('Unauthorized', 401);
  const p = req.nextUrl.searchParams;
  const sport = p.get('sport');
  const status = p.get('status');
  const q = p.get('q')?.trim().slice(0, 80);
  const page = Math.max(1, Math.min(10000, Number(p.get('page')) || 1));
  const base = bookingFilter(a);
  const where = {
    ...base,
    ...(sport === 'CRICKET' || sport === 'FOOTBALL' ? { sport: sport as Sport } : {}),
    ...(status === 'PENDING' || status === 'APPROVED' || status === 'REJECTED'
      ? { status: status as BookingStatus }
      : {}),
    ...(q
      ? {
          OR: [
            { teamName: { contains: q, mode: 'insensitive' as const } },
            { reference: { contains: q, mode: 'insensitive' as const } },
            { collegeName: { contains: q, mode: 'insensitive' as const } },
            { utr: { contains: q, mode: 'insensitive' as const } },
          ],
        }
      : {}),
  };

  const [items, total] = await Promise.all([
    db.booking.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * 25,
      take: 25,
      select: {
        id: true,
        reference: true,
        sport: true,
        status: true,
        leaderName: true,
        leaderEmail: true,
        leaderPhone: true,
        teamName: true,
        collegeName: true,
        collegeLocation: true,
        captainName: true,
        players: true,
        utr: true,
        amount: true,
        paymentUpiId: true,
        paymentPayee: true,
        paymentConfigVersion: true,
        rejectionReason: true,
        emailSentAt: true,
        emailError: true,
        checkedInAt: true,
        createdAt: true,
      },
    }),
    db.booking.count({ where }),
  ]);

  return json({
    items,
    total,
    page,
    pages: Math.ceil(total / 25),
  });
}
