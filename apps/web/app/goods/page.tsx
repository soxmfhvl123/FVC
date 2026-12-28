import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Footer } from '@/components/fvc/Footer';
import { SlipmatArt, StickersArt, ToteArt } from '@/components/fvc/GoodsArt';
import { TopBar } from '@/components/fvc/TopBar';
import { getGoods } from '@/lib/content';

export const metadata: Metadata = {
  title: 'Goods',
  description: 'FVC goods: totes, slipmats and stickers grown from bacteria.',
};

/** graphic key in goods.json → artwork. */
const ART: Record<string, ReactNode> = {
  'culture/tote': <ToteArt />,
  'culture/slipmat': <SlipmatArt />,
  'culture/stickers': <StickersArt />,
};

export default function GoodsPage() {
  const goods = getGoods();
  return (
    <>
      <TopBar current="/goods" />
      <main id="main">
        <div className="fvc-pagehead">
          <div className="fvc-section-label">
            <span>Sold through an outside store</span>
          </div>
          <h1>
            Goods
          </h1>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
          {goods.map((g) => (
            <article key={g.id} className="fvc-card" style={{ borderRight: 'var(--fvc-rule)', borderBottom: 'var(--fvc-rule)' }}>
              <div className="fvc-card-head">
                <h2 className="fvc-card-title" style={{ fontSize: 34 }}>
                  {g.name}
                </h2>
                <span className="fvc-note">
                  {g.id}
                </span>
              </div>
              {ART[g.graphic] ?? null}
              <div className="fvc-card-foot">
                <span className="fvc-note">
                  {g.price ?? ''}
                </span>
                {g.url ? (
                  <a href={g.url} className="fvc-cta" target="_blank" rel="noopener noreferrer">
                    Buy
                  </a>
                ) : (
                  <span className="fvc-note">
                    Not in the store yet
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      </main>
      <Footer />
    </>
  );
}
