import ChampionshipLoader from '@/components/ChampionshipLoader';

export default function AdminLoading() {
  return (
    <ChampionshipLoader
      variant="fullscreen"
      label="LOADING COMMAND CENTER…"
      sublabel="Connecting to tournament administration"
    />
  );
}
