import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { getObject } from '@/lib/storage';
import { fail } from '@/lib/http';
import { SPORTS, type SportKey } from '@/lib/constants';
import { buildFixedUpiUri, generateUpiQrPngBuffer } from '@/lib/upi';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  const p = await db.paymentSettings.findUnique({ where: { id: 'current' } });
  if (!p) return fail('QR not configured', 404);

  const rawSport = req.nextUrl.searchParams.get('sport')?.toUpperCase();
  const sport: SportKey = rawSport === 'FOOTBALL' ? 'FOOTBALL' : 'CRICKET';
  const download = req.nextUrl.searchParams.get('download') === '1';

  if (p.upiId) {
    const uri = buildFixedUpiUri({
      upiId: p.upiId,
      payeeName: p.payeeName,
      sport,
    });
    const png = await generateUpiQrPngBuffer(uri);
    const headers: Record<string, string> = {
      'Content-Type': 'image/png',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    };
    if (download) {
      headers['Content-Disposition'] =
        `attachment; filename="GCET-CUP-2027-${sport}-${SPORTS[sport].fee}-UPI-QR.png"`;
    }
    return new Response(new Uint8Array(png), { headers });
  }

  if (!p.qrImageKey) return fail('QR not configured', 404);
  const f = await getObject(p.qrImageKey);
  return new Response(new Uint8Array(f.bytes), {
    headers: {
      'Content-Type': f.contentType,
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
