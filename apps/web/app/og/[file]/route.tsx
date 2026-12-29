import { color } from '@fvc/engine';
import { ImageResponse } from 'next/og';
import { getStrain, getStrains } from '@/lib/content';
import { colonyDataUri } from '@/components/fvc/Colony';
import { cultureUri } from '@/lib/still';
import { isCulturePoster } from '@/lib/content';
import { Culture, culturePath, fvcFood } from '@/lib/culture';
import { archivoWide, germDataUri } from '@/lib/og';

/*
 * Social cards as real .png files (/og/site.png, /og/FVC-007.png). Static export writes
 * metadata image routes without an extension, which GitHub Pages serves with the wrong type.
 */
export const dynamic = 'force-static';
export const dynamicParams = false;

const size = { width: 1200, height: 630 };

export function generateStaticParams() {
  return [{ file: 'site.png' }, ...getStrains().flatMap((s) => [{ file: `${s.id}.png` }, { file: `${s.id}-cover.png` }])];
}

const src = (svg: string) => `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

/** The key visual, fully grown: FVC in bacteria on black. */
function siteCard() {
  const c = new Culture({ seed: 7, species: 'rod', food: fvcFood(206, 104), hw: 120, hh: 63, max: 1500, founders: 16, swimmers: 14 }).run(26);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-120 -63 240 126"><path d="${culturePath(c)}" fill="none" stroke="${color.white}" stroke-width="1.7" stroke-linecap="round"/></svg>`;
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: color.ink }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={src(svg)} width={1200} height={630} />
      </div>
    ),
    size,
  );
}

/** Side A's cover as a picture. */
function coverArt(id: string) {
  const strain = getStrain(id)!;
  const p = strain.posters?.A;
  const spot = strain.spot === color.ink ? color.spot : strain.spot;
  return p && isCulturePoster(p)
      ? cultureUri(p.culture)
      : strain.coverStyle === 'colony'
        ? colonyDataUri(strain.seed, strain.palette === 'night' ? 'robotron' : strain.palette)
        : germDataUri(strain.seed, spot, { N: 120, eyes: strain.eyes, two: strain.spot !== color.ink });
}

/** Square cover for the phone's lock screen. */
function coverCard(id: string) {
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
    <img src={coverArt(id)} width={512} height={512} />,
    { width: 512, height: 512 },
  );
}

/** The strain's cover (side A) next to its catalog number. */
async function strainCard(id: string) {
  const strain = getStrain(id)!;
  const art = coverArt(id);
  const font = await archivoWide(`${strain.id}FVC Records`);
  return new ImageResponse(
    (
      <div style={{ width: '100%', height: '100%', display: 'flex', background: color.ink, color: color.white, fontFamily: font ? 'Archivo' : undefined }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={art} width={630} height={630} />
        <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: 44 }}>
          <div style={{ display: 'flex', fontSize: 84, letterSpacing: -4, lineHeight: 1 }}>{strain.id}</div>
          <div style={{ display: 'flex', fontSize: 30 }}>FVC Records</div>
        </div>
      </div>
    ),
    { ...size, fonts: font ? [{ name: 'Archivo', data: font, weight: 900, style: 'normal' }] : undefined },
  );
}

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const id = (await params).file.replace(/\.png$/, '');
  if (id === 'site') return siteCard();
  return id.endsWith('-cover') ? coverCard(id.replace(/-cover$/, '')) : strainCard(id);
}
