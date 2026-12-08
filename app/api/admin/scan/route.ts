import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { fail, json } from '@/lib/http';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const a = await requireAdmin();
  if (!a) return fail('Unauthorized', 401);

  let code = (req.nextUrl.searchParams.get('code') || '').trim();
  if (!code) return fail('Enter or scan a QR code');

  if (code.includes('code=')) {
    try {
      const parsed = new URL(code, 'http://localhost');
      code = (parsed.searchParams.get('code') || '').trim();
    } catch {
      return fail('Invalid QR code');
    }
  }

  const lower = code.toLowerCase();
  const upper = code.toUpperCase();
  const isEntryCode = /^[0-9a-f]{48}$/.test(lower);
  const isReference = /^GCET27-(CR|FB)-[A-F0-9]{10}$/.test(upper);

  if (!isEntryCode && !isReference) {
    return fail('Invalid entry QR code or reference');
  }

  const b = await db.booking.findUnique({
    where: isEntryCode ? { entryCode: lower } : { reference: upper },
    select: {
      id: true,
      reference: true,
      teamName: true,
      sport: true,
      collegeName: true,
      leaderName: true,
      status: true,
      checkedInAt: true,
    },
  });

  if (!b || (a.sport && a.sport !== b.sport)) {
    return fail('Pass not found', 404);
  }

  return json({
    id: b.id,
    reference: b.reference,
    teamName: b.teamName,
    sport: b.sport,
    collegeName: b.collegeName,
    leaderName: b.leaderName,
    status: b.status,
    checkedInAt: b.checkedInAt,
  });
}
