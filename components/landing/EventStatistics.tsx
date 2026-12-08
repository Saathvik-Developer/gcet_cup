import { CalendarDays, Flame, MapPin, Trophy } from 'lucide-react';

const STATS = [
  {
    value: '₹1.15 LAKH',
    label: 'PRIZE POOL',
    icon: Trophy,
  },
  {
    value: '2 SPORTS',
    label: 'COMPETITIONS',
    icon: Flame,
  },
  {
    value: '09–12 JAN',
    label: 'EVENT DATES',
    icon: CalendarDays,
  },
  {
    value: 'TELANGANA',
    label: 'EVENT LOCATION',
    icon: MapPin,
  },
] as const;

export default function EventStatistics() {
  return (
    <div className="hero-stats-strip" data-hero-stats>
      {STATS.map((item) => {
        const Icon = item.icon;
        return (
          <div className="hero-stat-card" key={item.label} data-stat-card>
            <div className="stat-icon-well" aria-hidden="true">
              <Icon size={20} strokeWidth={2.1} />
            </div>
            <div className="stat-card-body">
              <strong>{item.value}</strong>
              <span>{item.label}</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
