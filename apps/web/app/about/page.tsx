import { color } from '@fvc/engine';
import type { Metadata } from 'next';
import { Footer } from '@/components/fvc/Footer';
import { CultureCanvas } from '@/components/culture/CultureCanvas';
import { TopBar } from '@/components/fvc/TopBar';
import { Dictionary } from '@/components/home/Dictionary';
import { site } from '@/lib/content';
import { CORE_SPECIES, cultureUri, SPECIES_INFO } from '@/lib/still';
import s from './about.module.css';

export const metadata: Metadata = {
  title: 'About FVC',
  description: site.about,
};

const NAME = [
  { word: 'FAT', plain: 'Big, thick', music: 'Fat beat, fat sound — thick, warm low end', brand: 'Thick sound, chubby germs' },
  { word: 'VIRUS', plain: 'A germ', music: 'Viral; an earworm you cannot shake', brand: 'Good music spreads from person to person' },
  { word: 'CARRIER', plain: 'Someone who carries a germ', music: 'A sound carrier — the record itself', brand: 'The record, the label and every listener carry it' },
];

export default function AboutPage() {
  return (
    <>
      <TopBar current="/about" />
      <main id="main">
        <section className={s.intro}>
          <div className={s.introText}>
            <h1 className={s.h1}>
              Fat Virus Carrier
            </h1>
            <p className={s.lede}>{site.about}</p>
            <p className={s.tag}>{site.tagline.main}</p>
          </div>
          <div className={s.introArt} role="img" aria-label="Comma-shaped bacteria growing under a microscope">
            <CultureCanvas kind="cover" seed={417} species="vibrio" body={color.white} dust={color.ink} />
          </div>
        </section>

        <section className={s.name} aria-labelledby="name-h">
          <h2 id="name-h" className={s.h2}>
            The name, three ways
          </h2>
          <table className="fvc-table">
            <thead>
              <tr>
                <th scope="col">Word</th>
                <th scope="col">Plain meaning</th>
                <th scope="col">In music</th>
                <th scope="col">At FVC</th>
              </tr>
            </thead>
            <tbody>
              {NAME.map((n) => (
                <tr key={n.word}>
                  <th scope="row" className={s.word}>
                    {n.word}
                  </th>
                  <td>{n.plain}</td>
                  <td>{n.music}</td>
                  <td>{n.brand}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <Dictionary vocabulary={site.vocabulary} limit={9} />

        <section aria-labelledby="sheet-h">
          <div className="fvc-section-label" style={{ padding: '18px 18px 12px', borderBottom: 'var(--fvc-rule)' }}>
            <h2 id="sheet-h" className={s.h2} style={{ margin: 0 }}>
              Six species
            </h2>
            <span>Habitat: headphones, car speakers, your ears</span>
          </div>
          <div className={s.sheet}>
            {CORE_SPECIES.map((sp, i) => (
              <figure key={sp} className={s.specimen}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={cultureUri({ seed: 23 + i, species: sp, spot: color.grey })} alt="" style={{ width: '100%' }} />
                <figcaption>
                  <span style={{ fontSize: 24, fontWeight: 500 }}>{SPECIES_INFO[sp].name}</span>
                  <span>{SPECIES_INFO[sp].note}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
