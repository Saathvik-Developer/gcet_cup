import { Suspense } from 'react';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Registration from '@/components/Registration';
import ChampionshipLoader from '@/components/ChampionshipLoader';

export default function Register() {
  return (
    <div className="page">
      <Nav />
      <main className="shell">
        <Suspense
          fallback={
            <ChampionshipLoader
              variant="page"
              label="INITIALIZING TEAM ENTRY…"
              sublabel="Loading sport fees, roster controls and locked UPI QR"
            />
          }
        >
          <Registration />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
