import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { fail, json, sameOrigin } from '@/lib/http';
import { deleteObject } from '@/lib/storage';

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!sameOrigin(req)) return fail('Invalid origin', 403);
  const a = await requireAdmin(['SUPER_ADMIN', 'ADMIN']);
  if (!a) return fail('Forbidden', 403);

  const { id } = await params;
  const b = await db.booking.findUnique({ where: { id } });
  if (!b) return fail('Not found', 404);
  if (a.sport && a.sport !== b.sport) return fail('Forbidden', 403);

  await db.$transaction(async (tx) => {
    await tx.receipt.deleteMany({ where: { bookingId: id } });
    await tx.booking.delete({ where: { id } });
    await tx.auditLog.create({
      data: {
        adminId: a.id,
        action: 'DELETE_BOOKING',
        targetId: id,
        details: {
          reference: b.reference,
          teamName: b.teamName,
          sport: b.sport,
          status: b.status,
          utr: b.utr,
          amount: b.amount,
        },
      },
    });
  });

  await Promise.allSettled([
    deleteObject(b.paymentProofKey),
    deleteObject(b.collegeProofKey),
  ]);

  return json({ ok: true, deletedId: id, reference: b.reference });
}
