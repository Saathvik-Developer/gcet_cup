import { Suspense } from 'react';
import Nav from '@/components/Nav';
import Footer from '@/components/Footer';
import Registration from '@/components/Registration';

export default function Register(){
  return (
    <div className="page">
      <Nav/>
      <main className="shell">
        <Suspense fallback={<div className="panel"><p>Loading registration form…</p></div>}>
          <Registration/>
        </Suspense>
      </main>
      <Footer/>
    </div>
  );
}
