import { NextRequest } from 'next/server';
import { db } from '@/lib/db';
import { requireAdmin } from '@/lib/auth';
import { fail, json, sameOrigin } from '@/lib/http';
import { sendApproval } from '@/lib/mail';
import { ensureReceipt } from '@/lib/receipt';

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!sameOrigin(req)) return fail('Invalid origin', 403);
  const a = await requireAdmin(['SUPER_ADMIN', 'ADMIN']);
  if (!a) return fail('Forbidden', 403);
  const { id } = await params;

  const existing = await db.booking.findUnique({
    where: { id },
    include: { receipt: true },
  });
  if (!existing) return fail('Not found', 404);
  if (a.sport && a.sport !== existing.sport) return fail('Forbidden', 403);
  if (existing.status === 'REJECTED') {
    return fail('Rejected registrations cannot be approved without an explicit new submission');
  }

  let updatedBooking = existing;
  const now = new Date();

  if (existing.status === 'PENDING') {
    const result = await db.booking.updateMany({
      where: { id, status: 'PENDING' },
      data: {
        status: 'APPROVED',
        reviewedBy: a.id,
        reviewedAt: now,
        rejectionReason: null,
      },
    });
    if (result.count !== 1) return fail('This registration was already processed', 409);

    updatedBooking = {
      ...existing,
      status: 'APPROVED',
      reviewedBy: a.id,
      reviewedAt: now,
      rejectionReason: null,
    };
  }

  const [receipt] = await Promise.all([
    existing.receipt ? Promise.resolve(existing.receipt) : ensureReceipt(updatedBooking),
    existing.status === 'PENDING'
      ? db.auditLog.create({
          data: {
            adminId: a.id,
            action: 'APPROVE',
            targetId: id,
            details: { reference: existing.reference, utr: existing.utr },
          },
        })
      : Promise.resolve(null),
  ]);

  if (updatedBooking.emailSentAt) {
    return json({ ok: true, emailSent: true, invoiceNumber: receipt.invoiceNumber });
  }

  try {
    await sendApproval(updatedBooking, receipt);
    await db.booking.update({
      where: { id },
      data: { emailSentAt: new Date(), emailError: null },
    });
    return json({ ok: true, emailSent: true, invoiceNumber: receipt.invoiceNumber });
  } catch (e) {
    const errMsg = e instanceof Error ? e.message.slice(0, 300) : 'Email failed';
    await db.booking.update({
      where: { id },
      data: { emailError: errMsg },
    });
    return json({
      ok: true,
      emailSent: false,
      invoiceNumber: receipt.invoiceNumber,
      message: 'Approved and receipt issued, but email failed; configure SMTP and use Resend pass.',
    });
  }
}
