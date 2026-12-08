import { requireAdmin } from '@/lib/auth';
import { db } from '@/lib/db';
import { fail } from '@/lib/http';
import { getObject } from '@/lib/storage';

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ kind: string; id: string }> }
) {
  const a = await requireAdmin();
  if (!a) return fail('Unauthorized', 401);
  const { kind, id } = await params;
  if (!['payment', 'college'].includes(kind)) return fail('Invalid file', 400);

  const b = await db.booking.findUnique({
    where: { id },
    select: { sport: true, paymentProofKey: true, collegeProofKey: true },
  });
  if (!b || (a.role === 'COORDINATOR' && a.sport && a.sport !== b.sport)) {
    return fail('Not found', 404);
  }

  const f = await getObject(kind === 'payment' ? b.paymentProofKey : b.collegeProofKey);
  return new Response(new Uint8Array(f.bytes), {
    headers: {
      'Content-Type': f.contentType,
      'Content-Disposition': 'inline',
      'Cache-Control': 'private, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; sandbox",
    },
  });
}
