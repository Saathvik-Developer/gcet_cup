import nodemailer, { type Transporter } from 'nodemailer';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Booking, Receipt } from '@prisma/client';
import { makePass } from './pass';
import { makeReceipt } from './receipt';
import { publicBase, SPORTS } from './constants';

const globalForMail = globalThis as unknown as {
  __gcetMailer?: Transporter;
  __gcetMailerKey?: string;
};

function mailer(): Transporter {
  const { SMTP_HOST, SMTP_USER, SMTP_PASSWORD, SMTP_FROM } = process.env;
  if (!SMTP_HOST || !SMTP_FROM) throw new Error('SMTP not configured');
  const localTest =
    process.env.NODE_ENV !== 'production' && process.env.SMTP_TEST_NO_AUTH === 'true';
  if (!localTest && (!SMTP_USER || !SMTP_PASSWORD)) {
    throw new Error('Official SMTP credentials are required');
  }

  const port = Number(process.env.SMTP_PORT || 587);
  const secure = process.env.SMTP_SECURE === 'true';
  const cacheKey = `${SMTP_HOST}:${port}:${secure}:${SMTP_USER || ''}:${localTest}`;

  if (globalForMail.__gcetMailer && globalForMail.__gcetMailerKey === cacheKey) {
    return globalForMail.__gcetMailer;
  }

  const transport = nodemailer.createTransport({
    host: SMTP_HOST,
    port,
    secure,
    pool: true,
    maxConnections: 3,
    maxMessages: 100,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    ...(localTest ? {} : { auth: { user: SMTP_USER, pass: SMTP_PASSWORD } }),
  });

  globalForMail.__gcetMailer = transport;
  globalForMail.__gcetMailerKey = cacheKey;
  return transport;
}

async function localOutbox(
  subject: string,
  to: string,
  body: string,
  attachments: { name: string; data: Uint8Array }[] = []
) {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('File outbox is disabled in production');
  }
  const dir = join(process.cwd(), '.local-outbox');
  await mkdir(dir, { recursive: true });
  const file = join(dir, `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
  await writeFile(`${file}.txt`, `To: ${to}\nSubject: ${subject}\n\n${body}\n`);
  await Promise.all(attachments.map((a) => writeFile(`${file}-${a.name}`, a.data)));
  console.log(`[LOCAL TEST OUTBOX] ${subject} → ${file}.txt`);
}

export async function sendRegistration(b: Booking) {
  if (process.env.EMAIL_TEST_MODE === 'file') {
    return localOutbox(
      `GCET CUP 2027 | Registration received | ${b.reference}`,
      b.leaderEmail,
      `Pending manual payment verification. Registration ${b.reference}\nTrack: ${publicBase()}/status/${b.accessToken}`
    );
  }
  await mailer().sendMail({
    from: process.env.SMTP_FROM,
    to: b.leaderEmail,
    subject: `GCET CUP 2027 | Registration received | ${b.reference}`,
    text: `Hello ${b.leaderName},\n\nYour ${SPORTS[b.sport].name} team registration (${b.teamName}) was received. Reference: ${b.reference}. Payment is PENDING manual verification; this is NOT an entry pass.\n\nTrack: ${publicBase()}/status/${b.accessToken}\n\nGCET CUP 2027 Organizing Committee`,
  });
}

export async function sendApproval(b: Booking, r: Receipt) {
  const [pass, receipt] = await Promise.all([makePass(b), makeReceipt(b, r)]);
  const receiptUrl = `${publicBase()}/api/registration/${b.accessToken}/receipt`;
  const body = `Hello ${b.leaderName},\n\nYour ${SPORTS[b.sport].name} team ${b.teamName} is APPROVED after payment verification. Your official team entry pass and paid registration receipt are attached.\n\nInvoice: ${r.invoiceNumber}\nVerify receipt: ${publicBase()}/api/receipt/${r.verificationCode}\nReceipt download: ${receiptUrl}\nStatus and pass: ${publicBase()}/status/${b.accessToken}\n\nGCET CUP Organizing Committee`;

  if (process.env.EMAIL_TEST_MODE === 'file') {
    return localOutbox(`GCET CUP 2027 | Approved | ${b.reference}`, b.leaderEmail, body, [
      { name: `GCET-CUP-2027-${b.reference}-pass.pdf`, data: pass },
      { name: `${r.invoiceNumber}-receipt.pdf`, data: receipt },
    ]);
  }

  await mailer().sendMail({
    from: process.env.SMTP_FROM,
    to: b.leaderEmail,
    subject: `GCET CUP 2027 | Approved — Pass and Receipt | ${b.reference}`,
    text: body,
    attachments: [
      {
        filename: `GCET-CUP-2027-${b.reference}-pass.pdf`,
        content: pass,
        contentType: 'application/pdf',
      },
      {
        filename: `${r.invoiceNumber}-receipt.pdf`,
        content: receipt,
        contentType: 'application/pdf',
      },
    ],
  });
}
