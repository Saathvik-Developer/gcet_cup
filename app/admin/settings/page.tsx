'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';
import AdminShell from '@/components/AdminShell';
import ChampionshipLoader from '@/components/ChampionshipLoader';
import { SPORTS } from '@/lib/constants';
import { buildFixedUpiUri, generateUpiQrDataUrl } from '@/lib/upi';

type Data = {
  payment: {
    upiId: string;
    payeeName: string;
    qrImageKey: string | null;
    version: number;
  };
  event: {
    registrationOpen: boolean;
    cricketLimit: number | null;
    footballLimit: number | null;
  };
};

export default function Settings() {
  const [d, setD] = useState<Data | null>(null);
  const [qr, setQr] = useState<File | null>(null);
  const [clearQr, setClearQr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [previewQrs, setPreviewQrs] = useState<{
    CRICKET: string;
    FOOTBALL: string;
  } | null>(null);

  useEffect(() => {
    fetch('/api/admin/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data && data.payment) setD(data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const upi = d?.payment.upiId?.trim() || '';
    const payee = d?.payment.payeeName?.trim() || 'GCET CUP 2027';
    if (!/^[a-zA-Z0-9._-]+@[a-zA-Z0-9._-]+$/.test(upi)) {
      setPreviewQrs(null);
      return;
    }

    let cancelled = false;
    Promise.all([
      generateUpiQrDataUrl(
        buildFixedUpiUri({ upiId: upi, payeeName: payee, sport: 'CRICKET' })
      ),
      generateUpiQrDataUrl(
        buildFixedUpiUri({ upiId: upi, payeeName: payee, sport: 'FOOTBALL' })
      ),
    ])
      .then(([cricket, football]) => {
        if (!cancelled) setPreviewQrs({ CRICKET: cricket, FOOTBALL: football });
      })
      .catch(() => {
        if (!cancelled) setPreviewQrs(null);
      });

    return () => {
      cancelled = true;
    };
  }, [d?.payment.upiId, d?.payment.payeeName]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!d) return;
    if (
      !confirm(
        'Update public payment instructions now? New registrants will see the new QR/UPI; old bookings retain the original UPI record.'
      )
    )
      return;

    setBusy(true);
    setNotice('');
    try {
      const f = new FormData();
      f.set('upiId', d.payment.upiId);
      f.set('payeeName', d.payment.payeeName);
      f.set(
        'cricketLimit',
        d.event.cricketLimit == null ? '' : String(d.event.cricketLimit)
      );
      f.set(
        'footballLimit',
        d.event.footballLimit == null ? '' : String(d.event.footballLimit)
      );
      f.set('registrationOpen', String(d.event.registrationOpen));
      f.set('clearQr', String(clearQr));
      if (qr) f.set('qrFile', qr);

      const r = await fetch('/api/admin/settings', { method: 'POST', body: f });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      setD(data);
      setQr(null);
      setClearQr(false);
      setNotice(
        'Payment instructions updated. All new registrations use QR version ' +
          data.payment.version +
          '.'
      );
    } catch (e) {
      setNotice('Error: ' + (e instanceof Error ? e.message : 'Update failed'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <AdminShell>
      {() => (
        <>
          <h2 className="heading" style={{ fontSize: 42 }}>
            PAYMENT & EVENT SETTINGS.
          </h2>
          <p className="subtle">
            Only the super admin can change public payment details. Changing a QR never
            rewrites the UPI saved against earlier registrations.
          </p>
          {!d ? (
            <ChampionshipLoader
              variant="inline"
              label="LOADING PAYMENT & EVENT SETTINGS…"
              sublabel="Fetching UPI configuration and squad caps"
            />
          ) : (
            <form className="panel" onSubmit={submit}>
              <h2>Live UPI recipient</h2>
              <div className="form-grid">
                <div className="field">
                  <label>Official UPI ID *</label>
                  <input
                    required
                    value={d.payment.upiId}
                    onChange={(e) =>
                      setD(
                        (p) =>
                          p && {
                            ...p,
                            payment: { ...p.payment, upiId: e.target.value },
                          }
                      )
                    }
                    placeholder="gcetcup@bank"
                  />
                </div>
                <div className="field">
                  <label>Recipient / payee name *</label>
                  <input
                    required
                    value={d.payment.payeeName}
                    onChange={(e) =>
                      setD(
                        (p) =>
                          p && {
                            ...p,
                            payment: { ...p.payment, payeeName: e.target.value },
                          }
                      )
                    }
                  />
                </div>
              </div>

              <div className="notice">
                Current payment settings version: <strong>{d.payment.version}</strong>.
                Public registration automatically generates universal fixed-amount UPI QRs
                (₹{SPORTS.CRICKET.fee.toLocaleString('en-IN')} Cricket · ₹
                {SPORTS.FOOTBALL.fee.toLocaleString('en-IN')} Football) from this UPI ID
                so teams cannot alter the payable fee.
              </div>

              {previewQrs && (
                <div
                  className="form-grid"
                  style={{ marginTop: 18, marginBottom: 18 }}
                >
                  <div className="notice" style={{ textAlign: 'center' }}>
                    <Image
                      unoptimized
                      src={previewQrs.CRICKET}
                      alt="Cricket locked UPI QR preview"
                      width={160}
                      height={160}
                      className="qr-img"
                      style={{ width: 160, height: 160, margin: '0 auto 10px' }}
                    />
                    <strong>Cricket Locked QR · ₹{SPORTS.CRICKET.fee.toLocaleString('en-IN')}</strong>
                  </div>
                  <div className="notice" style={{ textAlign: 'center' }}>
                    <Image
                      unoptimized
                      src={previewQrs.FOOTBALL}
                      alt="Football locked UPI QR preview"
                      width={160}
                      height={160}
                      className="qr-img"
                      style={{ width: 160, height: 160, margin: '0 auto 10px' }}
                    />
                    <strong>Football Locked QR · ₹{SPORTS.FOOTBALL.fee.toLocaleString('en-IN')}</strong>
                  </div>
                </div>
              )}

              <div className="spacer" />
              <div className="field">
                <label>Backup static QR image (optional archival upload)</label>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={(e) => setQr(e.target.files?.[0] || null)}
                />
                <small>
                  Leave empty unless storing an archive copy. Public checkout always
                  serves the sport-locked fixed-amount QRs generated from your UPI ID.
                </small>
              </div>
              <label className="checkrow" style={{ marginBottom: 22 }}>
                <input
                  type="checkbox"
                  checked={clearQr}
                  onChange={(e) => setClearQr(e.target.checked)}
                />
                <span>Clear archived static QR image reference.</span>
              </label>

              <h2>Registration controls</h2>
              <div className="form-grid">
                <div className="field">
                  <label>Cricket maximum teams (blank = unlimited)</label>
                  <input
                    type="number"
                    min={1}
                    value={d.event.cricketLimit ?? ''}
                    onChange={(e) =>
                      setD(
                        (p) =>
                          p && {
                            ...p,
                            event: {
                              ...p.event,
                              cricketLimit:
                                e.target.value === '' ? null : Number(e.target.value),
                            },
                          }
                      )
                    }
                  />
                </div>
                <div className="field">
                  <label>Football maximum teams (blank = unlimited)</label>
                  <input
                    type="number"
                    min={1}
                    value={d.event.footballLimit ?? ''}
                    onChange={(e) =>
                      setD(
                        (p) =>
                          p && {
                            ...p,
                            event: {
                              ...p.event,
                              footballLimit:
                                e.target.value === '' ? null : Number(e.target.value),
                            },
                          }
                      )
                    }
                  />
                </div>
              </div>
              <label className="checkrow" style={{ marginBottom: 20 }}>
                <input
                  type="checkbox"
                  checked={d.event.registrationOpen}
                  onChange={(e) =>
                    setD(
                      (p) =>
                        p && {
                          ...p,
                          event: { ...p.event, registrationOpen: e.target.checked },
                        }
                    )
                  }
                />
                <span>
                  Accept new registrations (sport deadlines still apply automatically)
                </span>
              </label>

              {notice && <div className="notice">{notice}</div>}
              <button className="btn" style={{ marginTop: 20 }} disabled={busy}>
                {busy ? 'Saving…' : 'Save payment and registration settings'}
              </button>
            </form>
          )}
        </>
      )}
    </AdminShell>
  );
}
