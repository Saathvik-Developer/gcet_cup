'use client';

import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminShell from '@/components/AdminShell';
import ChampionshipLoader from '@/components/ChampionshipLoader';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  Loader2,
  QrCode,
  ShieldAlert,
  Upload,
  Vibrate,
  X,
  XCircle,
} from 'lucide-react';

type Result = {
  id: string;
  reference: string;
  teamName: string;
  sport: string;
  collegeName: string;
  leaderName: string;
  status: string;
  checkedInAt: string | null;
};

type VerdictKind = 'approved' | 'checked_in_now' | 'already_in' | 'pending' | 'rejected' | 'error';

type ScanPopup = {
  verdict: VerdictKind;
  title: string;
  subtitle: string;
  result: Result | null;
};

type ScanHistoryItem = {
  key: string;
  time: string;
  teamName: string;
  reference: string;
  verdict: VerdictKind;
};

type ScannerInstance = {
  stop: () => Promise<void>;
  clear: () => void;
  scanFile: (file: File, showImage?: boolean) => Promise<string>;
};

export default function Scan() {
  return (
    <AdminShell>
      {() => (
        <Suspense
          fallback={
            <ChampionshipLoader
              variant="page"
              label="CALIBRATING GATE SCANNER…"
              sublabel="Preparing QR reader and check-in console"
            />
          }
        >
          <ScanInner />
        </Suspense>
      )}
    </AdminShell>
  );
}

function ScanInner() {
  const params = useSearchParams();
  const initial = params.get('code') || '';
  const [code, setCode] = useState(initial);
  const [popup, setPopup] = useState<ScanPopup | null>(null);
  const [message, setMessage] = useState('');
  const [running, setRunning] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);
  const [autoCheckin, setAutoCheckin] = useState(false);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);

  const scanner = useRef<ScannerInstance | null>(null);
  const searching = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastScanRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const vibrationRef = useRef(vibrationEnabled);
  const autoCheckinRef = useRef(autoCheckin);
  const popupOpenRef = useRef(false);

  useEffect(() => {
    vibrationRef.current = vibrationEnabled;
  }, [vibrationEnabled]);

  useEffect(() => {
    autoCheckinRef.current = autoCheckin;
  }, [autoCheckin]);

  useEffect(() => {
    popupOpenRef.current = popup !== null;
  }, [popup]);

  const buzz = useCallback((pattern: number | number[]) => {
    if (!vibrationRef.current) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on unsupported browsers
      }
    }
  }, []);

  const recordHistory = useCallback(
    (teamName: string, reference: string, verdict: VerdictKind) => {
      setHistory((prev) => [
        {
          key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          time: new Date().toLocaleTimeString('en-IN'),
          teamName,
          reference,
          verdict,
        },
        ...prev.slice(0, 7),
      ]);
    },
    []
  );

  const performCheckin = useCallback(
    async (target: Result): Promise<boolean> => {
      setCheckingIn(true);
      try {
        const r = await fetch(`/api/admin/bookings/${target.id}/checkin`, {
          method: 'POST',
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) {
          buzz([220, 70, 220]);
          const errText = d.error || `Check-in failed (${r.status})`;
          setMessage(errText);
          setPopup({
            verdict: 'rejected',
            title: 'CHECK-IN BLOCKED',
            subtitle: errText,
            result: target,
          });
          return false;
        }
        const checkedAt = new Date().toISOString();
        const updated: Result = { ...target, checkedInAt: checkedAt };
        buzz([80, 45, 140]);
        setMessage(`ENTRY CONFIRMED — ${target.teamName}`);
        setPopup({
          verdict: 'checked_in_now',
          title: 'ENTRY CONFIRMED',
          subtitle: `${target.teamName} verified & checked in at the gate.`,
          result: updated,
        });
        recordHistory(target.teamName, target.reference, 'checked_in_now');
        return true;
      } catch {
        buzz([220, 70, 220]);
        setMessage('Network error while confirming check-in. Please retry.');
        return false;
      } finally {
        setCheckingIn(false);
      }
    },
    [buzz, recordHistory]
  );

  const lookup = useCallback(
    async (value: string) => {
      const trimmed = value.trim();
      if (!trimmed || searching.current) return;
      searching.current = true;
      setLookingUp(true);
      setMessage('');

      try {
        const r = await fetch('/api/admin/scan?code=' + encodeURIComponent(trimmed), {
          cache: 'no-store',
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) {
          const errMsg = d.error || `Invalid pass (${r.status})`;
          buzz([240, 70, 240]);
          setMessage(errMsg);
          setPopup({
            verdict: 'error',
            title: 'INVALID / NOT FOUND',
            subtitle: errMsg,
            result: null,
          });
          recordHistory('Unknown Pass', trimmed.slice(0, 18), 'error');
          return;
        }

        const team = d as Result;

        if (team.checkedInAt) {
          buzz([110, 60, 110]);
          setMessage(`ALREADY CHECKED IN — ${team.teamName}`);
          setPopup({
            verdict: 'already_in',
            title: 'ALREADY CHECKED IN',
            subtitle: `Checked in earlier at ${new Date(team.checkedInAt).toLocaleString('en-IN')}.`,
            result: team,
          });
          recordHistory(team.teamName, team.reference, 'already_in');
          return;
        }

        if (team.status === 'APPROVED') {
          if (autoCheckinRef.current) {
            await performCheckin(team);
          } else {
            buzz([80, 45, 130]);
            setMessage(`APPROVED PASS — ${team.teamName}`);
            setPopup({
              verdict: 'approved',
              title: 'APPROVED · VALID PASS',
              subtitle: 'Payment verified. Ready to admit this team.',
              result: team,
            });
            recordHistory(team.teamName, team.reference, 'approved');
          }
          return;
        }

        if (team.status === 'PENDING') {
          buzz([130, 60, 130]);
          setMessage(`NOT APPROVED YET — Payment verification pending for ${team.teamName}`);
          setPopup({
            verdict: 'pending',
            title: 'NOT APPROVED YET (PENDING)',
            subtitle: 'Payment verification has not been approved by admins.',
            result: team,
          });
          recordHistory(team.teamName, team.reference, 'pending');
          return;
        }

        buzz([240, 70, 240]);
        setMessage(`REJECTED PASS — ${team.teamName}`);
        setPopup({
          verdict: 'rejected',
          title: 'PASS REJECTED',
          subtitle: 'This registration was rejected and cannot enter.',
          result: team,
        });
        recordHistory(team.teamName, team.reference, 'rejected');
      } catch (e) {
        buzz([240, 70, 240]);
        const errMsg = e instanceof Error ? e.message : 'Invalid pass';
        setMessage(errMsg);
        setPopup({
          verdict: 'error',
          title: 'SCAN ERROR',
          subtitle: errMsg,
          result: null,
        });
      } finally {
        searching.current = false;
        setLookingUp(false);
      }
    },
    [buzz, performCheckin, recordHistory]
  );

  useEffect(() => {
    if (initial) lookup(initial);
  }, [initial, lookup]);

  const stop = useCallback(async () => {
    const inst = scanner.current;
    scanner.current = null;
    if (inst) {
      try {
        await inst.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        inst.clear();
      } catch {
        // Ignore clear error
      }
    }
    setRunning(false);
  }, []);

  async function start() {
    setMessage('');
    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      await stop();
      const s = new Html5Qrcode('scanner-reader') as unknown as ScannerInstance;
      scanner.current = s;

      let cameraConfig: string | { facingMode: string } = { facingMode: 'environment' };
      try {
        const cameras = await Html5Qrcode.getCameras();
        if (cameras.length > 0) {
          const backCam = cameras.find((c) => /back|rear|environment/i.test(c.label));
          cameraConfig = (backCam || cameras[0]).id;
        }
      } catch {
        // Fall back to facingMode constraint if getCameras fails
      }

      await (s as unknown as {
        start: (
          cam: string | { facingMode: string },
          cfg: { fps: number; qrbox: { width: number; height: number } },
          onSuccess: (txt: string) => void,
          onErr: () => void
        ) => Promise<void>;
      }).start(
        cameraConfig,
        { fps: 12, qrbox: { width: 240, height: 240 } },
        (txt) => {
          const clean = txt.trim();
          if (!clean) return;
          const now = Date.now();
          if (searching.current) return;
          // Prevent spamming identical QR while held in frame
          if (
            clean === lastScanRef.current.code &&
            (popupOpenRef.current || now - lastScanRef.current.at < 3500)
          ) {
            return;
          }
          lastScanRef.current = { code: clean, at: now };
          buzz(35);
          setCode(clean);
          // Camera keeps running continuously for the next team pass
          lookup(clean);
        },
        () => {}
      );
      setRunning(true);
    } catch {
      scanner.current = null;
      setMessage(
        'Camera unavailable. Allow camera access (HTTPS on mobile), upload a QR image, or enter the code manually.'
      );
      setRunning(false);
    }
  }

  async function scanImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage('');
    try {
      const wasRunning = running;
      if (wasRunning) await stop();
      const { Html5Qrcode } = await import('html5-qrcode');
      const s = new Html5Qrcode('scanner-reader') as unknown as ScannerInstance;
      const decoded = await s.scanFile(file, false);
      try {
        s.clear();
      } catch {}
      buzz(35);
      setCode(decoded);
      await lookup(decoded);
    } catch {
      buzz([240, 70, 240]);
      setPopup({
        verdict: 'error',
        title: 'QR NOT DETECTED',
        subtitle:
          'Could not detect a valid QR code in that image. Try a clearer crop of the pass QR.',
        result: null,
      });
    }
  }

  useEffect(() => {
    return () => {
      if (scanner.current) {
        scanner.current.stop().catch(() => {});
        scanner.current = null;
      }
    };
  }, []);

  useEffect(() => {
    if (!popup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !checkingIn) setPopup(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [popup, checkingIn]);

  const verdictStyle = (verdict: VerdictKind) => {
    if (verdict === 'approved' || verdict === 'checked_in_now') return 'verdict-approved';
    if (verdict === 'already_in' || verdict === 'pending') return 'verdict-warn';
    return 'verdict-denied';
  };

  const bannerStyle = (verdict: VerdictKind) => {
    if (verdict === 'approved' || verdict === 'checked_in_now') return 'approved';
    if (verdict === 'already_in' || verdict === 'pending') return 'warn';
    return 'denied';
  };

  const pillClass = (verdict: VerdictKind) => {
    if (verdict === 'approved' || verdict === 'checked_in_now') return 'APPROVED';
    if (verdict === 'already_in' || verdict === 'pending') return 'PENDING';
    return 'REJECTED';
  };

  return (
    <>
      <span className="eyebrow">GATE OPERATIONS · CONTINUOUS MODE</span>
      <h2 className="admin-page-heading">QR ENTRY SCANNER.</h2>
      <p className="subtle">
        Continuous one-after-one scanning with instant haptic vibration and pop-up verdict
        cards. The camera stays live until you stop it.
      </p>

      <div className="panel" style={{ maxWidth: 660 }}>
        <h2>Scan or enter a team pass</h2>

        <div className="inline-actions" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className="btn"
            onClick={running ? stop : start}
          >
            {running ? (
              <>
                <CameraOff size={16} /> Stop continuous camera
              </>
            ) : (
              <>
                <Camera size={16} /> Start continuous scanner
              </>
            )}
          </button>
          <button
            type="button"
            className="btn alt"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={15} /> Scan QR image
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={scanImageFile}
            style={{ display: 'none' }}
          />
        </div>

        <div
          className="inline-actions"
          style={{
            marginBottom: 14,
            padding: '10px 12px',
            borderRadius: 12,
            background: 'rgba(5, 11, 20, 0.55)',
            border: '1px solid rgba(255,255,255,0.08)',
            alignItems: 'center',
          }}
        >
          <label className="checkrow" style={{ margin: 0, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={vibrationEnabled}
              onChange={(e) => {
                const next = e.target.checked;
                setVibrationEnabled(next);
                if (next && typeof navigator !== 'undefined' && navigator.vibrate) {
                  navigator.vibrate(40);
                }
              }}
            />
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Vibrate size={14} /> Haptic vibration feedback
            </span>
          </label>
          <label className="checkrow" style={{ margin: 0, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={autoCheckin}
              onChange={(e) => setAutoCheckin(e.target.checked)}
            />
            <span>Auto check-in valid approved QR</span>
          </label>
          {running && (
            <span className="status-pill APPROVED" style={{ marginLeft: 'auto' }}>
              LIVE CONTINUOUS SCAN
            </span>
          )}
        </div>

        <div id="scanner-reader" className="camera" />

        <form
          onSubmit={(e) => {
            e.preventDefault();
            lookup(code);
          }}
        >
          <div className="field">
            <label>Manual QR code, pass scan URL, or reference (e.g. GCET27-CR-...)</label>
            <input
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Paste QR code / scan URL / GCET27-CR-..."
            />
          </div>
          <div className="inline-actions">
            <button
              type="submit"
              className="btn alt"
              disabled={!code.trim() || lookingUp}
            >
              {lookingUp ? (
                <>
                  <Loader2 size={15} className="spin" /> Verifying…
                </>
              ) : (
                <>
                  <QrCode size={15} /> Verify QR
                </>
              )}
            </button>
            {(code || message) && (
              <button
                type="button"
                className="btn ghost"
                onClick={() => {
                  setCode('');
                  setMessage('');
                  setPopup(null);
                  lastScanRef.current = { code: '', at: 0 };
                }}
              >
                Clear input
              </button>
            )}
          </div>
        </form>

        {message && (
          <div
            className={
              'notice ' +
              (message.includes('CONFIRMED') || message.includes('APPROVED PASS')
                ? 'success'
                : message.includes('REJECTED') || message.includes('unavailable')
                  ? 'error'
                  : 'warn')
            }
            style={{ marginTop: 18 }}
          >
            {message}
          </div>
        )}

        {history.length > 0 && (
          <div className="scan-history-list">
            <span className="eyebrow" style={{ marginTop: 8 }}>
              RECENT GATE SCANS ({history.length})
            </span>
            {history.map((item) => (
              <div className="scan-history-row" key={item.key}>
                <div style={{ minWidth: 0 }}>
                  <strong>{item.teamName}</strong>{' '}
                  <span className="subtle">({item.reference})</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span className="subtle">{item.time}</span>
                  <span className={`status-pill ${pillClass(item.verdict)}`}>
                    {item.verdict === 'checked_in_now'
                      ? 'CHECKED IN'
                      : item.verdict === 'approved'
                        ? 'APPROVED'
                        : item.verdict === 'already_in'
                          ? 'DUPLICATE'
                          : item.verdict === 'pending'
                            ? 'PENDING'
                            : 'DENIED'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {popup && (
        <div
          className="scan-popup-overlay"
          role="dialog"
          aria-modal="true"
          onClick={() => {
            if (!checkingIn) setPopup(null);
          }}
        >
          <div
            className={`scan-popup-card ${verdictStyle(popup.verdict)}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className={`scan-popup-banner ${bannerStyle(popup.verdict)}`}>
              {popup.verdict === 'approved' || popup.verdict === 'checked_in_now' ? (
                <CheckCircle2 size={28} style={{ flexShrink: 0 }} />
              ) : popup.verdict === 'already_in' || popup.verdict === 'pending' ? (
                <AlertTriangle size={28} style={{ flexShrink: 0 }} />
              ) : popup.verdict === 'rejected' ? (
                <XCircle size={28} style={{ flexShrink: 0 }} />
              ) : (
                <ShieldAlert size={28} style={{ flexShrink: 0 }} />
              )}
              <div style={{ minWidth: 0 }}>
                <strong style={{ display: 'block', fontSize: 16, letterSpacing: '0.04em' }}>
                  {popup.title}
                </strong>
                <span style={{ fontSize: 13, opacity: 0.92 }}>{popup.subtitle}</span>
              </div>
            </div>

            {popup.result && (
              <div className="feature-list" style={{ marginBottom: 18 }}>
                <div>
                  <strong>{popup.result.teamName}</strong>
                  <small>
                    {popup.result.reference} · {popup.result.sport}
                  </small>
                </div>
                <div>
                  <strong>College &amp; Leader</strong>
                  <small>
                    {popup.result.collegeName} · {popup.result.leaderName}
                  </small>
                </div>
                <div>
                  <strong>Approval Status</strong>
                  <small>
                    {popup.result.status}
                    {popup.result.checkedInAt
                      ? ` · Checked in ${new Date(popup.result.checkedInAt).toLocaleString('en-IN')}`
                      : ''}
                  </small>
                </div>
              </div>
            )}

            <div className="inline-actions">
              {popup.verdict === 'approved' && popup.result && !popup.result.checkedInAt && (
                <button
                  type="button"
                  className="btn"
                  style={{ flex: '1 1 200px' }}
                  disabled={checkingIn}
                  onClick={() => performCheckin(popup.result!)}
                >
                  {checkingIn ? (
                    <>
                      <Loader2 size={16} className="spin" /> Confirming entry…
                    </>
                  ) : (
                    <>
                      <CheckCircle2 size={16} /> Confirm team entry ✓
                    </>
                  )}
                </button>
              )}
              <button
                type="button"
                className={
                  popup.verdict === 'approved' ? 'btn ghost' : 'btn alt'
                }
                style={{ flex: popup.verdict === 'approved' ? undefined : '1 1 180px' }}
                disabled={checkingIn}
                onClick={() => setPopup(null)}
              >
                <X size={15} /> {running ? 'Scan next team' : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
