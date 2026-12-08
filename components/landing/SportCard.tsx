import Image from 'next/image';
import Link from 'next/link';
import { ArrowUpRight, CalendarDays } from 'lucide-react';
import type { SportKey } from '@/lib/constants';

type SportCardProps = {
  sportKey: SportKey;
  name: string;
  fee: number;
  winner: number;
  runner: number;
  dates: string;
  deadlineLabel: string;
  imageSrc: string;
  imageAlt: string;
};

export default function SportCard({
  sportKey,
  name,
  fee,
  winner,
  runner,
  dates,
  deadlineLabel,
  imageSrc,
  imageAlt,
}: SportCardProps) {
  return (
    <article
      className={`sport-card ${sportKey.toLowerCase()}`}
      data-sport-card={sportKey}
    >
      <div className="sport-media-mask" data-sport-media>
        <Image
          src={imageSrc}
          alt={imageAlt}
          width={960}
          height={540}
          loading="lazy"
          className="sport-media-img"
        />
        <span className="sport-badge">{name.toUpperCase()} · MEN</span>
      </div>

      <div className="sport-card-body" data-sport-body>
        <div className="sport-header-row">
          <div>
            <div className="tag">Team registration</div>
            <h3 className="sport-name">
              {name.toUpperCase()} <small>(M)</small>
            </h3>
          </div>
          <div className="fee">
            ₹{fee.toLocaleString('en-IN')}
            <span>per team</span>
          </div>
        </div>

        <div className="prize">
          <div>
            <span>WINNER</span>
            <strong>₹{winner.toLocaleString('en-IN')}</strong>
          </div>
          <div>
            <span>RUNNER-UP</span>
            <strong>₹{runner.toLocaleString('en-IN')}</strong>
          </div>
        </div>

        <div className="sport-meta">
          <div>
            <CalendarDays size={15} style={{ verticalAlign: 'middle', marginRight: 8 }} />
            {dates}
          </div>
          <div>{deadlineLabel}</div>
        </div>

        <Link href={`/register?sport=${sportKey}`} className="btn sport-cta">
          Register for {name} <ArrowUpRight size={17} className="btn-arrow" />
        </Link>
      </div>
    </article>
  );
}
