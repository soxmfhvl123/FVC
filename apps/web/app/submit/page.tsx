import type { Metadata } from 'next';
import { Footer } from '@/components/fvc/Footer';
import { SubmissionForm } from '@/components/fvc/Forms';
import { CultureCanvas } from '@/components/culture/CultureCanvas';
import { TopBar } from '@/components/fvc/TopBar';

export const metadata: Metadata = {
  title: 'Sample Submission',
  description: 'Send FVC a sample. If it catches, we’ll write back.',
};

export default function SubmitPage() {
  return (
    <>
      <TopBar />
      <main id="main" className="fvc-grid2 fvc-rule-b">
        <div className="fvc-col-l fvc-pagehead" style={{ borderRight: 'var(--fvc-rule)', borderBottom: 'none', background: 'var(--fvc-grey)' }}>
          <div className="fvc-section-label">
            <span>Demos</span>
            <span>Open</span>
          </div>
          <h1>
            Submit a sample
          </h1>
          <p className="fvc-prose" style={{ marginTop: 22 }}>
            Got something fat? Send us a link. We listen to everything that comes in, and we reply when a sample catches.
          </p>
          <div style={{ position: 'relative', aspectRatio: '1', marginTop: 28, background: '#FF5B47' }}>
            <CultureCanvas kind="cover" seed={41} species="chain" body="#0B0B0B" dust="#F7F7F5" />
          </div>
        </div>
        <div style={{ padding: '30px 24px 40px' }}>
          <SubmissionForm />
        </div>
      </main>
      <Footer />
    </>
  );
}
