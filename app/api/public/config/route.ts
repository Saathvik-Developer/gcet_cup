import { db } from '@/lib/db';
import { fail, json } from '@/lib/http';
import { SPORTS, type SportKey } from '@/lib/constants';
import { getCachedConfig, setCachedConfig } from '@/lib/config-cache';
import { buildFixedUpiUri, generateUpiQrDataUrl } from '@/lib/upi';

export const dynamic = 'force-dynamic';

export async function GET() {
  const cached = getCachedConfig();
  if (cached) {
    return json(cached);
  }

  try {
    const [payment, event] = await Promise.all([
      db.paymentSettings.findUnique({ where: { id: 'current' } }),
      db.eventSettings.findUnique({ where: { id: 'current' } }),
    ]);

    const p = payment || {
      upiId: '',
      payeeName: 'GCET CUP 2027',
      qrImageKey: null,
      version: 1,
    };

    let qrUrls: Record<SportKey, string> | null = null;
    let upiLinks: Record<SportKey, string> | null = null;

    if (p.upiId) {
      const cricketUri = buildFixedUpiUri({
        upiId: p.upiId,
        payeeName: p.payeeName,
        sport: 'CRICKET',
      });
      const footballUri = buildFixedUpiUri({
        upiId: p.upiId,
        payeeName: p.payeeName,
        sport: 'FOOTBALL',
      });
      const [cricketQr, footballQr] = await Promise.all([
        generateUpiQrDataUrl(cricketUri),
        generateUpiQrDataUrl(footballUri),
      ]);
      upiLinks = { CRICKET: cricketUri, FOOTBALL: footballUri };
      qrUrls = { CRICKET: cricketQr, FOOTBALL: footballQr };
    }

    const result = {
      sports: SPORTS,
      payment: {
        upiId: p.upiId,
        payeeName: p.payeeName,
        version: p.version,
        qrUrl: qrUrls ? qrUrls.CRICKET : null,
        qrUrls,
        upiLinks,
      },
      event: {
        registrationOpen: event?.registrationOpen ?? true,
        cricketLimit: event?.cricketLimit ?? null,
        footballLimit: event?.footballLimit ?? null,
      },
    };

    setCachedConfig(result);
    return json(result);
  } catch {
    return fail('Registration service is temporarily unavailable. Please try again later.', 503);
  }
}
