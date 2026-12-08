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
  Volume2,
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

type VerdictKind =
  | 'approved'
  | 'checked_in_now'
  | 'already_in'
  | 'pending'
  | 'rejected'
  | 'error';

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

type CameraPermission = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable';
type ScanMode = 'continuous' | 'single';

type ScannerInstance = {
  start: (
    cam: string | { facingMode: string },
    cfg: {
      fps: number;
      qrbox: (vw: number, vh: number) => { width: number; height: number };
      aspectRatio: number;
    },
    onSuccess: (txt: string) => void,
    onErr: () => void
  ) => Promise<void>;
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
  const [scannerActive, setScannerActive] = useState(false);
  const [cameraPermission, setCameraPermission] = useState<CameraPermission>('idle');
  const [cameraError, setCameraError] = useState('');
  const [scanMode, setScanMode] = useState<ScanMode>('continuous');
  const [lookingUp, setLookingUp] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const [vibrationEnabled, setVibrationEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoCheckin, setAutoCheckin] = useState(false);
  const [history, setHistory] = useState<ScanHistoryItem[]>([]);
  const [gateStats, setGateStats] = useState<{
    entered: number;
    remaining: number;
    total: number;
  } | null>(null);

  const html5QrRef = useRef<ScannerInstance | null>(null);
  const searching = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastScannedRef = useRef<{ code: string; at: number }>({ code: '', at: 0 });
  const autoClearTimerRef = useRef<number | null>(null);

  const scanModeRef = useRef<ScanMode>(scanMode);
  const vibrationRef = useRef(vibrationEnabled);
  const soundRef = useRef(soundEnabled);
  const autoCheckinRef = useRef(autoCheckin);
  const popupOpenRef = useRef(false);

  useEffect(() => {
    scanModeRef.current = scanMode;
  }, [scanMode]);

  useEffect(() => {
    vibrationRef.current = vibrationEnabled;
  }, [vibrationEnabled]);

  useEffect(() => {
    soundRef.current = soundEnabled;
  }, [soundEnabled]);

  useEffect(() => {
    autoCheckinRef.current = autoCheckin;
  }, [autoCheckin]);

  useEffect(() => {
    popupOpenRef.current = popup !== null;
  }, [popup]);

  const loadGateStats = useCallback(async () => {
    try {
      const r = await fetch(`/api/admin/stats?t=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) return;
      const d = await r.json();
      const total = Number(d.approved ?? 0);
      const entered = Number(d.checkins ?? 0);
      setGateStats({
        entered,
        total,
        remaining: Math.max(0, total - entered),
      });
    } catch {
      // Non-blocking metrics fetch
    }
  }, []);

  useEffect(() => {
    loadGateStats();
  }, [loadGateStats]);

  const clearAutoAdvance = useCallback(() => {
    if (autoClearTimerRef.current !== null) {
      window.clearTimeout(autoClearTimerRef.current);
      autoClearTimerRef.current = null;
    }
  }, []);

  const buzz = useCallback((pattern: number | number[]) => {
    if (!vibrationRef.current) return;
    if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
      try {
        navigator.vibrate(pattern);
      } catch {
        // Ignore on browsers that disallow vibration
      }
    }
  }, []);

  const playSound = useCallback((type: 'success' | 'duplicate' | 'error' | 'warning') => {
    if (!soundRef.current || typeof window === 'undefined') return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return;

      const audioCtx = new AudioCtx();
      if (type === 'duplicate') {
        [600, 450, 320].forEach((freq, i) => {
          const osc = audioCtx.createOscillator();
          const gain = audioCtx.createGain();
          osc.connect(gain);
          gain.connect(audioCtx.destination);
          osc.frequency.value = freq;
          osc.type = 'square';
          gain.gain.setValueAtTime(0.32, audioCtx.currentTime + i * 0.16);
          gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + i * 0.16 + 0.14);
          osc.start(audioCtx.currentTime + i * 0.16);
          osc.stop(audioCtx.currentTime + i * 0.16 + 0.14);
        });
        return;
      }

      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      if (type === 'success') {
        osc.frequency.value = 880;
        osc.type = 'sine';
        gain.gain.setValueAtTime(0.38, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.35);
      } else if (type === 'error') {
        osc.frequency.value = 300;
        osc.type = 'square';
        gain.gain.setValueAtTime(0.28, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.3);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.3);
      } else {
        osc.frequency.value = 520;
        osc.type = 'sawtooth';
        gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.32);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.32);
      }
    } catch {
      // Ignore audio autoplay blocks cleanly
    }
  }, []);

  const recordHistory = useCallback(
    (teamName: string, reference: string, verdict: VerdictKind) => {
      setHistory((prev) => [
        {
          key: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          time: new Date().toLocaleTimeString('en-IN', {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          teamName,
          reference,
          verdict,
        },
        ...prev.slice(0, 19),
      ]);
    },
    []
  );

  const dismissPopup = useCallback(() => {
    clearAutoAdvance();
    setPopup(null);
    setCode('');
    lastScannedRef.current = { code: '', at: 0 };
  }, [clearAutoAdvance]);

  const performCheckin = useCallback(
    async (target: Result): Promise<boolean> => {
      clearAutoAdvance();
      setCheckingIn(true);
      try {
        const r = await fetch(`/api/admin/bookings/${target.id}/checkin`, {
          method: 'POST',
        });
        const d = await r.json().catch(() => ({}));
        if (!r.ok) {
          buzz([220, 70, 220]);
          playSound('error');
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
        playSound('success');
        setMessage(`ENTRY CONFIRMED — ${target.teamName}`);
        setPopup({
          verdict: 'checked_in_now',
          title: 'ENTRY GRANTED',
          subtitle: `${target.teamName} verified & checked in at the gate.`,
          result: updated,
        });
        recordHistory(target.teamName, target.reference, 'checked_in_now');
        loadGateStats();

        if (scanModeRef.current === 'continuous') {
          autoClearTimerRef.current = window.setTimeout(() => {
            setPopup(null);
            setCode('');
            lastScannedRef.current = { code: '', at: 0 };
          }, 2200);
        }
        return true;
      } catch {
        buzz([220, 70, 220]);
        playSound('error');
        setMessage('Network error while confirming check-in. Please retry.');
        return false;
      } finally {
        setCheckingIn(false);
      }
    },
    [buzz, clearAutoAdvance, loadGateStats, playSound, recordHistory]
  );

  const lookup = useCallback(
    async (value: string) => {
      const trimmed = value.trim();
      if (!trimmed || searching.current) return;
      clearAutoAdvance();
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
          playSound('error');
          setMessage(errMsg);
          setPopup({
            verdict: 'error',
            title: 'INVALID PASS',
            subtitle: errMsg,
            result: null,
          });
          recordHistory('Unknown Pass', trimmed.slice(0, 18), 'error');
          return;
        }

        const team = d as Result;

        if (team.checkedInAt) {
          buzz([130, 60, 130, 60, 130]);
          playSound('duplicate');
          setMessage(`DUPLICATE PASS — ${team.teamName} ALREADY CHECKED IN`);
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
            playSound('success');
            setMessage(`VALID PASS — ${team.teamName}`);
            setPopup({
              verdict: 'approved',
              title: 'APPROVED · ALLOW ENTRY',
              subtitle: 'Payment verified. Tap Confirm Entry to mark team check-in.',
              result: team,
            });
            recordHistory(team.teamName, team.reference, 'approved');
          }
          return;
        }

        if (team.status === 'PENDING') {
          buzz([130, 60, 130]);
          playSound('warning');
          setMessage(`NOT APPROVED YET — Payment pending for ${team.teamName}`);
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
        playSound('error');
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
        playSound('error');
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
    [buzz, clearAutoAdvance, performCheckin, playSound, recordHistory]
  );

  useEffect(() => {
    if (initial) lookup(initial);
  }, [initial, lookup]);

  const stopScanner = useCallback(async () => {
    const inst = html5QrRef.current;
    html5QrRef.current = null;
    if (inst) {
      try {
        await inst.stop();
      } catch {
        // Ignore if already stopped
      }
      try {
        inst.clear();
      } catch {
        // Ignore clear errors
      }
    }
    setScannerActive(false);
  }, []);

  const requestCameraAndStart = useCallback(async () => {
    setCameraError('');
    setMessage('');

    const isSecure =
      window.isSecureContext ||
      window.location.protocol === 'https:' ||
      window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1';

    if (!isSecure) {
      setCameraPermission('unavailable');
      setCameraError(
        'Camera requires HTTPS. You are on HTTP which blocks camera access on mobile. Please open this page over HTTPS.'
      );
      return;
    }

    setCameraPermission('requesting');
    setScannerActive(true);
    await new Promise((r) => window.setTimeout(r, 300));

    try {
      const { Html5Qrcode } = await import('html5-qrcode');
      if (html5QrRef.current) {
        try {
          await html5QrRef.current.stop();
        } catch {}
        try {
          html5QrRef.current.clear();
        } catch {}
        html5QrRef.current = null;
      }

      const html5Qr = new Html5Qrcode('scanner-reader') as unknown as ScannerInstance;
      html5QrRef.current = html5Qr;

      await html5Qr.start(
        { facingMode: 'environment' },
        {
          fps: 10,
          qrbox: (vw, vh) => {
            const edge = Math.min(vw, vh);
            const size = Math.max(180, Math.min(280, Math.floor(edge * 0.7)));
            return { width: size, height: size };
          },
          aspectRatio: 1.0,
        },
        (decodedText) => {
          const clean = decodedText.trim();
          if (!clean) return;
          const now = Date.now();
          if (searching.current) return;
          if (
            clean === lastScannedRef.current.code &&
            (popupOpenRef.current || now - lastScannedRef.current.at < 3000)
          ) {
            return;
          }
          lastScannedRef.current = { code: clean, at: now };
          window.setTimeout(() => {
            if (lastScannedRef.current.code === clean && !popupOpenRef.current) {
              lastScannedRef.current = { code: '', at: 0 };
            }
          }, 3000);

          buzz(35);
          setCode(clean);
          lookup(clean);

          if (scanModeRef.current === 'single') {
            html5Qr
              .stop()
              .then(() => {
                try {
                  html5Qr.clear();
                } catch {}
                if (html5QrRef.current === html5Qr) html5QrRef.current = null;
                setScannerActive(false);
              })
              .catch(() => {});
          }
        },
        () => {}
      );

      setCameraPermission('granted');
    } catch (e) {
      setScannerActive(false);
      html5QrRef.current = null;
      const errObj = e as { message?: string };
      const msg = String(errObj?.message || e || '').toLowerCase();

      if (msg.includes('permission') || msg.includes('denied') || msg.includes('notallowed')) {
        setCameraPermission('denied');
        setCameraError(
          'Camera permission denied. On mobile: tap the lock/info icon in the address bar -> Camera -> Allow, then reload.'
        );
      } else if (
        msg.includes('not found') ||
        msg.includes('requested device not found') ||
        msg.includes('no camera')
      ) {
        setCameraPermission('unavailable');
        setCameraError('No camera found on this device.');
      } else if (
        msg.includes('not readable') ||
        msg.includes('could not start') ||
        msg.includes('in use')
      ) {
        setCameraPermission('unavailable');
        setCameraError(
          'Camera is busy or blocked. Close other apps using the camera and try again.'
        );
      } else if (msg.includes('secure context') || msg.includes('mediadevices')) {
        setCameraPermission('unavailable');
        setCameraError('Camera requires HTTPS. Please open this page via HTTPS.');
      } else {
        setCameraPermission('unavailable');
        setCameraError(`Camera error: ${errObj?.message || String(e)}`);
      }
    }
  }, [buzz, lookup]);

  async function scanImageFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage('');
    try {
      if (scannerActive) await stopScanner();
      const { Html5Qrcode } = await import('html5-qrcode');
      const s = new Html5Qrcode('scanner-file-decoder') as unknown as ScannerInstance;
      const decoded = await s.scanFile(file, false);
      try {
        s.clear();
      } catch {}
      buzz(35);
      setCode(decoded);
      await lookup(decoded);
    } catch {
      buzz([240, 70, 240]);
      playSound('error');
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
      clearAutoAdvance();
      if (html5QrRef.current) {
        html5QrRef.current.stop().catch(() => {});
        html5QrRef.current = null;
      }
    };
  }, [clearAutoAdvance]);

  useEffect(() => {
    if (!popup) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !checkingIn) dismissPopup();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [popup, checkingIn, dismissPopup]);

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
        Continuous one-after-one scanning with haptic vibration, audio cues, and pop-up
        verdict cards. Only approved passes can enter once.
      </p>

      {gateStats && (
        <div
          className="stats-grid"
          style={{
            gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
            maxWidth: 660,
            marginBottom: 16,
          }}
        >
          <div className="stat" style={{ padding: '14px 16px' }}>
            <label>Entered</label>
            <strong style={{ fontSize: 26, color: '#7df0be' }}>{gateStats.entered}</strong>
          </div>
          <div className="stat" style={{ padding: '14px 16px' }}>
            <label>Remaining</label>
            <strong style={{ fontSize: 26, color: '#ffc875' }}>{gateStats.remaining}</strong>
          </div>
          <div className="stat" style={{ padding: '14px 16px' }}>
            <label>Approved passes</label>
            <strong style={{ fontSize: 26, color: 'var(--orange-primary)' }}>
              {gateStats.total}
            </strong>
          </div>
        </div>
      )}

      <div className="panel" style={{ maxWidth: 660 }}>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: 10,
            flexWrap: 'wrap',
            marginBottom: 14,
          }}
        >
          <h2 style={{ margin: 0 }}>Scan or enter a team pass</h2>
          <div className="inline-actions" style={{ gap: 6 }}>
            <button
              type="button"
              className={`btn small ${scanMode === 'continuous' ? '' : 'ghost'}`}
              onClick={() => setScanMode('continuous')}
            >
              Continuous
            </button>
            <button
              type="button"
              className={`btn small ${scanMode === 'single' ? '' : 'ghost'}`}
              onClick={() => setScanMode('single')}
            >
              Single
            </button>
          </div>
        </div>

        <div className="inline-actions" style={{ marginBottom: 14 }}>
          <button
            type="button"
            className="btn"
            disabled={cameraPermission === 'requesting'}
            onClick={scannerActive ? stopScanner : requestCameraAndStart}
          >
            {scannerActive ? (
              <>
                <CameraOff size={16} /> Stop scanner
              </>
            ) : cameraPermission === 'requesting' ? (
              <>
                <Loader2 size={16} className="spin" /> Starting camera…
              </>
            ) : (
              <>
                <Camera size={16} /> Start camera scanner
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
              <Vibrate size={14} /> Vibration
            </span>
          </label>
          <label className="checkrow" style={{ margin: 0, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={soundEnabled}
              onChange={(e) => setSoundEnabled(e.target.checked)}
            />
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <Volume2 size={14} /> Sound alert
            </span>
          </label>
          <label className="checkrow" style={{ margin: 0, fontSize: 13 }}>
            <input
              type="checkbox"
              checked={autoCheckin}
              onChange={(e) => setAutoCheckin(e.target.checked)}
            />
            <span>Auto check-in valid QR</span>
          </label>
          {scannerActive && (
            <span className="status-pill APPROVED" style={{ marginLeft: 'auto' }}>
              {scanMode === 'continuous' ? 'CONTINUOUS LIVE' : 'SINGLE SCAN LIVE'}
            </span>
          )}
        </div>

        {cameraPermission === 'denied' && cameraError && (
          <div className="notice error" style={{ marginBottom: 14 }}>
            <strong>Camera access denied:</strong> {cameraError}
          </div>
        )}

        {cameraPermission === 'unavailable' && cameraError && (
          <div className="notice warn" style={{ marginBottom: 14 }}>
            {cameraError}
          </div>
        )}

        {!scannerActive && cameraPermission === 'idle' && (
          <div className="notice" style={{ marginBottom: 14 }}>
            Tap <strong>Start camera scanner</strong> and allow camera permission. Point at each
            team pass QR one after another — verdicts pop up instantly with vibration &amp; sound.
          </div>
        )}

        {scannerActive && (
          <div
            id="scanner-reader"
            className="camera"
            style={{
              minHeight: 260,
              background: '#000',
              borderRadius: 12,
              marginBottom: 14,
            }}
          />
        )}

        <div id="scanner-file-decoder" style={{ display: 'none' }} />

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
                  setMessage('');
                  dismissPopup();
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
              (message.includes('CONFIRMED') || message.includes('VALID PASS')
                ? 'success'
                : message.includes('REJECTED') || message.includes('DUPLICATE')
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
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: 8,
              }}
            >
              <span className="eyebrow">SCAN LOG ({history.length})</span>
              <button
                type="button"
                className="btn small ghost"
                onClick={() => setHistory([])}
              >
                Clear log
              </button>
            </div>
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
                      ? 'ENTERED'
                      : item.verdict === 'approved'
                        ? 'VALID'
                        : item.verdict === 'already_in'
                          ? 'DUPE'
                          : item.verdict === 'pending'
                            ? 'PENDING'
                            : 'INVALID'}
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
            if (!checkingIn) dismissPopup();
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
              {popup.verdict === 'approved' &&
                popup.result &&
                !popup.result.checkedInAt && (
                  <button
                    type="button"
                    className="btn"
                    style={{ flex: '1 1 200px' }}
                    disabled={checkingIn}
                    onClick={() => performCheckin(popup.result!)}
                  >
                    {checkingIn ? (
                      <>
                        <Loader2 size={16} className="spin" /> Marking…
                      </>
                    ) : (
                      <>
                        <CheckCircle2 size={16} /> Confirm Entry ✓
                      </>
                    )}
                  </button>
                )}
              <button
                type="button"
                className={popup.verdict === 'approved' ? 'btn ghost' : 'btn alt'}
                style={{ flex: popup.verdict === 'approved' ? undefined : '1 1 180px' }}
                disabled={checkingIn}
                onClick={dismissPopup}
              >
                <X size={15} />{' '}
                {popup.verdict === 'checked_in_now'
                  ? 'Next Scan →'
                  : scannerActive
                    ? 'Scan next team'
                    : 'Close'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
