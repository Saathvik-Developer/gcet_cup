import QRCode from 'qrcode';
import { SPORTS, type SportKey } from '@/lib/constants';

/**
 * Strips UPI URI delimiters and collapses whitespace so strict banking and PSP parsers
 * never split parameters on payee names or transaction notes.
 */
export function sanitizeUpiText(value: string, fallback: string, maxLen = 45): string {
  const cleaned = value
    .replace(/[&=/?#%+\r\n\t]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

/**
 * Builds an NPCI-compliant fixed-amount UPI pay URI (`am=<fee.00>&cu=INR`, omitting `mam`)
 * using RFC-3986 percent encoding (`%20` rather than `+`) for universal app compatibility.
 */
export function buildFixedUpiUri({
  upiId,
  payeeName,
  sport,
}: {
  upiId: string;
  payeeName: string;
  sport: SportKey;
}): string {
  const pa = upiId.trim();
  const pn = sanitizeUpiText(payeeName, 'GCET CUP 2027', 45);
  const amount = SPORTS[sport].fee.toFixed(2);
  const tn = sanitizeUpiText(`GCET CUP 2027 ${SPORTS[sport].name} Fee`, 'GCET CUP 2027 Fee', 40);

  return `upi://pay?pa=${encodeURIComponent(pa)}&pn=${encodeURIComponent(pn)}&am=${amount}&cu=INR&tn=${encodeURIComponent(tn)}`;
}

const QR_OPTIONS = {
  width: 512,
  margin: 4,
  errorCorrectionLevel: 'M' as const,
  color: {
    dark: '#000000ff',
    light: '#ffffffff',
  },
};

export function generateUpiQrDataUrl(upiUri: string): Promise<string> {
  return QRCode.toDataURL(upiUri, QR_OPTIONS);
}

export function generateUpiQrPngBuffer(upiUri: string): Promise<Buffer> {
  return QRCode.toBuffer(upiUri, {
    ...QR_OPTIONS,
    type: 'png',
  });
}
