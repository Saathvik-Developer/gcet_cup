import Image from 'next/image';

export type ChampionshipLoaderProps = {
  variant?: 'fullscreen' | 'page' | 'inline';
  label?: string;
  sublabel?: string;
  leaving?: boolean;
};

export default function ChampionshipLoader({
  variant = 'page',
  label = 'ENTERING ARENA…',
  sublabel,
  leaving = false,
}: ChampionshipLoaderProps) {
  const containerClass =
    variant === 'fullscreen'
      ? `gcet-loader-screen${leaving ? ' is-leaving' : ''}`
      : variant === 'inline'
        ? 'gcet-loader-inline'
        : 'gcet-loader-page';

  const logoSize = variant === 'inline' ? 24 : 36;

  return (
    <div className={containerClass} role="status" aria-live="polite" aria-label={label}>
      <div className="gcet-loader-card">
        <div className="gcet-orbit-stage" aria-hidden="true">
          <div className="gcet-orbit-outer" />
          <div className="gcet-orbit-inner" />
          <div className="gcet-orbit-core">
            <Image
              unoptimized
              priority
              src="/mascot-crest.png"
              alt=""
              width={logoSize}
              height={logoSize}
              style={{ objectFit: 'contain' }}
            />
          </div>
        </div>

        {variant !== 'inline' && (
          <div className="gcet-loader-brand">
            <span className="gcet-eq-bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            GCET CUP <span>2027</span>
          </div>
        )}

        <p className="gcet-loader-label">{label}</p>
        {sublabel && <p className="gcet-loader-sub">{sublabel}</p>}

        <div className="gcet-telemetry-track" aria-hidden="true">
          <div className="gcet-telemetry-beam" />
        </div>
      </div>
    </div>
  );
}
