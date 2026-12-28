import { color } from '@fvc/engine';
import type { Metadata } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { CultureCanvas } from '@/components/culture/CultureCanvas';
import { CultureRecord } from '@/components/fvc/CultureRecord';
import { Footer } from '@/components/fvc/Footer';
import { TopBar } from '@/components/fvc/TopBar';
import s from '@/components/lab/lab.module.css';
import type { ToolId } from '@/components/lab/Tools';
import { TOOLS } from './tools';

export const metadata: Metadata = {
  title: 'FVC Lab',
  description: 'Four tools that grow FVC artwork: covers, plates, words and records.',
};

const ART: Record<ToolId, { ground: string; art: ReactNode }> = {
  germinator: { ground: color.magenta, art: <CultureCanvas kind="cover" seed={88} species="vibrio" body={color.ink} dust={color.white} /> },
  colony: { ground: color.ink, art: <CultureCanvas kind="dish" seed={7} species="coccus" ink={color.spot} label="Round bacteria on a plate" /> },
  mutator: { ground: color.ink, art: <CultureCanvas kind="word" text="CATCH IT" seed={1} species="rod" ink={color.acid} label="Bacteria growing into the words CATCH IT" /> },
  'pressing-plant': {
    ground: color.greyDark,
    art: (
      <div className={s.record}>
        <CultureRecord seed={12} species="rod" base="black" pal="outbreak" />
      </div>
    ),
  },
};

export default function LabPage() {
  return (
    <>
      <TopBar current="/lab" />
      <main id="main">
        <div className="fvc-pagehead" style={{ borderBottom: 'none' }}>
          <h1>Lab</h1>
        </div>
        <div className={s.hub}>
          {TOOLS.map((t) => (
            <Link key={t.id} href={`/lab/${t.id}`} className={s.tile}>
              <div className={s.stage} style={{ background: ART[t.id].ground }} aria-hidden="true">
                {ART[t.id].art}
              </div>
              <span className={s.name}>{t.name}</span>
              <span className={s.blurb}>{t.blurb}</span>
            </Link>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
