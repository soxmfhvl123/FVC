import Link from 'next/link';
import { Footer } from '@/components/fvc/Footer';
import { TopBar } from '@/components/fvc/TopBar';
import { seedPath, stroke } from '@/lib/still';

const art = seedPath(404);

export default function NotFound() {
  return (
    <>
      <TopBar />
      <main id="main" className="fvc-pagehead" style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap', minHeight: '50vh' }}>
        <svg viewBox="-15 -15 30 30" width="220" height="220" aria-hidden="true">
          <path d={art.d} stroke="currentColor" {...stroke(art.species)} />
        </svg>
        <div>
          <div className="fvc-section-label">
            <span>404, a dormant strain</span>
          </div>
          <h1>
            Nothing here
          </h1>
          <p className="fvc-prose">This strain never spread. Try the index instead.</p>
          <Link href="/strains" className="fvc-cta">
            Strain index
          </Link>
        </div>
      </main>
      <Footer />
    </>
  );
}
