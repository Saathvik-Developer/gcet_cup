'use client';
import { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import AdminShell from '@/components/AdminShell';
import ChampionshipLoader from '@/components/ChampionshipLoader';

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
  const [result, setResult] = useState<Result | null>(null);
  const [message, setMessage] = useState('');
  const [running, setRunning] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [checkingIn, setCheckingIn] = useState(false);
  const scanner = useRef<ScannerInstance | null>(null);
  const searching = useRef(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const lookup = useCallback(async (value: string) => {
    const trimmed = value.trim();
    if (!trimmed || searching.current) return;
    searching.current = true;
    setLookingUp(true);
    setMessage('');
    setResult(null);
    try {
      const r = await fetch('/api/admin/scan?code=' + encodeURIComponent(trimmed), {
        cache: 'no-store',
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) throw new Error(d.error || `Lookup failed (${r.status})`);
      setResult(d);
    } catch (e) {
      setMessage(e instanceof Error ? e.message : 'Invalid pass');
    } finally {
      searching.current = false;
      setLookingUp(false);
    }
  }, []);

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
        { fps: 10, qrbox: { width: 240, height: 240 } },
        (txt) => {
          setCode(txt);
          lookup(txt);
          stop();
        },
        () => {}
      );
      setRunning(true);
    } catch {
      scanner.current = null;
      setMessage(
        'Camera unavailable. Allow camera access (or use HTTPS on mobile), upload a QR image, or paste the QR code/reference manually.'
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
      if (running) await stop();
      const { Html5Qrcode } = await import('html5-qrcode');
      const s = new Html5Qrcode('scanner-reader') as unknown as ScannerInstance;
      const decoded = await s.scanFile(file, false);
      try {
        s.clear();
      } catch {}
      setCode(decoded);
      await lookup(decoded);
    } catch {
      setMessage('Could not detect a valid QR code in that image. Try a clearer crop of the pass QR.');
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

  async function checkin() {
    if (!result || checkingIn) return;
    if (!confirm(`Check in team ${result.teamName}? QR passes can only be checked in once.`))
      return;
    setCheckingIn(true);
    setMessage('');
    try {
      const r = await fetch(`/api/admin/bookings/${result.id}/checkin`, {
        method: 'POST',
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) {
        setMessage(d.error || `Check-in failed (${r.status})`);
        return;
      }
      setMessage('ENTRY CONFIRMED — ' + result.teamName);
      setResult({ ...result, checkedInAt: new Date().toISOString() });
    } catch {
      setMessage('Network error while confirming check-in. Please retry.');
    } finally {
      setCheckingIn(false);
    }
  }

  function resetScan() {
    setCode('');
    setResult(null);
    setMessage('');
  }

  return (
    <>
      <span className="eyebrow">GATE OPERATIONS</span>
      <h2 className="heading" style={{ fontSize: 44 }}>
        QR ENTRY SCANNER.
      </h2>
      <p className="subtle">
        Only approved team passes can be checked in. Each team receives one official entry QR and a
        single recorded check-in.
      </p>
      <div className="panel" style={{ maxWidth: 620 }}>
        <h2>Scan or enter a team pass</h2>
        <div className="inline-actions">
          <button type="button" className="btn" onClick={running ? stop : start}>
            {running ? 'Stop camera' : 'Start camera scanner'}
          </button>
          <button
            type="button"
            className="btn alt"
            onClick={() => fileInputRef.current?.click()}
          >
            Scan QR image
          </button>
          {(result || code || message) && (
            <button type="button" className="btn ghost" onClick={resetScan}>
              Clear / next team
            </button>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={scanImageFile}
            style={{ display: 'none' }}
          />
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
          <button type="submit" className="btn alt" disabled={!code.trim() || lookingUp}>
            {lookingUp ? 'Verifying…' : 'Verify QR'}
          </button>
        </form>
        {message && (
          <div
            className={'notice ' + (message.includes('CONFIRMED') ? 'success' : 'warn')}
            style={{ marginTop: 20 }}
          >
            {message}
          </div>
        )}
        {result && (
          <div className="panel" style={{ marginTop: 23, background: 'var(--surface-deep)' }}>
            <span className={'status-pill ' + result.status}>{result.status}</span>
            <h2 style={{ marginTop: 12 }}>{result.teamName}</h2>
            <p className="subtle">
              {result.reference} · {result.sport}
              <br />
              {result.collegeName}
              <br />
              Team leader: {result.leaderName}
            </p>
            {result.checkedInAt ? (
              <div className="notice warn">
                ALREADY CHECKED IN · {new Date(result.checkedInAt).toLocaleString('en-IN')}
              </div>
            ) : result.status === 'APPROVED' ? (
              <button type="button" className="btn" disabled={checkingIn} onClick={checkin}>
                {checkingIn ? 'Confirming…' : 'Confirm team entry ✓'}
              </button>
            ) : (
              <div className="notice error">
                INVALID FOR ENTRY: Payment has not been approved.
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
