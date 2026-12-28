'use client';

import { color } from '@fvc/engine';
import { type ReactNode, useState } from 'react';
import { CultureCanvas, download } from '@/components/culture/CultureCanvas';
import { EFFECT_IDS, type EffectId, EFFECTS } from '@/components/culture/effects';
import { CultureRecord } from '@/components/fvc/CultureRecord';
import { type BaseName, type PalName, VINYL_BASES, VINYL_PALETTES } from '@/components/fvc/Vinyl';
import type { SpeciesId } from '@/lib/culture';
import { coverInks, cultureStill, SPECIES_IDS, SPECIES_INFO } from '@/lib/still';
import { randomSeed, useUrlState } from '@/lib/useUrlState';
import s from './lab.module.css';

export type ToolId = 'germinator' | 'pressing-plant' | 'colony' | 'mutator';

const pick = <T extends string>(v: string, allowed: readonly T[], fallback: T): T => (allowed.includes(v as T) ? (v as T) : fallback);
const posInt = (n: number, fallback: number) => (Number.isInteger(n) && n > 0 && n < 1e6 ? n : fallback);
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

const GROUNDS = { coral: color.spot, acid: color.acid, cobalt: color.cobalt, magenta: color.magenta, yellow: color.yellow, white: color.white, black: color.ink };
type Ground = keyof typeof GROUNDS;
const GROUND_IDS = Object.keys(GROUNDS) as Ground[];
/** Tracking inks that read on black. */
const INKS = ['acid', 'coral', 'magenta', 'yellow', 'white'] as const;
/** Short enough to fit inside letters. */
const WRITERS: SpeciesId[] = ['rod', 'coccus', 'vibrio', 'square', 'star', 'ring'];

const cleanWord = (t: string) => t.toUpperCase().replace(/[^A-Z0-9 .!?&-]/g, '').slice(0, 20);

function Picks<T extends string>({ label, value, options, name, onPick }: { label: string; value: T; options: readonly T[]; name: (v: T) => string; onPick: (v: T) => void }) {
  return (
    <div className={s.group} role="group" aria-label={label}>
      <span>{label}</span>
      {options.map((o) => (
        <button key={o} type="button" className={s.pick} aria-pressed={o === value} onClick={() => onPick(o)}>
          {name(o)}
        </button>
      ))}
    </div>
  );
}

function Swatches<T extends Ground>({ label, value, options, onPick }: { label: string; value: T; options: readonly T[]; onPick: (v: T) => void }) {
  return (
    <div className={s.group} role="group" aria-label={label}>
      <span>{label}</span>
      {options.map((o) => (
        <button key={o} type="button" className={s.swatch} style={{ background: GROUNDS[o] }} aria-label={cap(o)} aria-pressed={o === value} onClick={() => onPick(o)} />
      ))}
    </div>
  );
}

const SpeciesPicks = ({ value, options = SPECIES_IDS, onPick }: { value: SpeciesId; options?: readonly SpeciesId[]; onPick: (v: SpeciesId) => void }) => (
  <Picks label="Species" value={value} options={options} name={(v) => SPECIES_INFO[v].name} onPick={onPick} />
);

const EffectPicks = ({ value, onPick }: { value: EffectId; onPick: (v: EffectId) => void }) => (
  <Picks label="Effect" value={value} options={EFFECT_IDS} name={(v) => EFFECTS[v]} onPick={onPick} />
);
const any = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

function Tool({ name, intro, seed, view, ground, children }: { name: string; intro: string; seed: number; view: ReactNode; ground?: string; children: ReactNode }) {
  return (
    <div className={s.tool}>
      <div className={s.panel}>
        <h1>{name}</h1>
        <p>{intro}</p>
        {children}
        <p className={s.foot}>Seed {seed}. The link in your address bar keeps these settings.</p>
      </div>
      <div className={s.view} style={{ background: ground }}>
        {view}
      </div>
    </div>
  );
}

/** Grow a cover: a species, a colour, a number. */
export function Germinator() {
  const [st, set] = useUrlState({ seed: 1991, sp: 'spirillum', spot: 'acid', fx: 'none', track: 0 }, true);
  const seed = posInt(st.seed, 1991);
  const species = pick(st.sp, SPECIES_IDS, 'spirillum');
  const ground = pick(st.spot, GROUND_IDS, 'acid');
  const effect = pick(st.fx, EFFECT_IDS, 'none');
  const [shots, setShots] = useState(0);
  const spot = GROUNDS[ground];
  const inks = coverInks(spot);
  return (
    <Tool
      name="Germinator"
      intro="Grows a cover the way ours are grown. Pick a species, a colour and an effect, then let it multiply."
      seed={seed}
      ground={spot}
      view={
        <div role="img" aria-label={`${SPECIES_INFO[species].name} colony growing on ${ground}, seed ${seed}`}>
          <CultureCanvas kind="cover" effect={effect} shots={shots} file={`fvc-${species}-${seed}`} seed={seed} species={species} ink={st.track ? inks.body : undefined} {...inks} />
        </div>
      }
    >
      <SpeciesPicks value={species} onPick={(sp) => set({ sp })} />
      <Swatches label="Colour" value={ground} options={GROUND_IDS} onPick={(v) => set({ spot: v })} />
      <EffectPicks value={effect} onPick={(fx) => set({ fx })} />
      <Picks label="Tracking" value={st.track ? 'on' : 'off'} options={['off', 'on']} name={cap} onPick={(v) => set({ track: v === 'on' ? 1 : 0 })} />
      <div className={s.actions}>
        <button type="button" className={s.act} onClick={() => set({ seed: randomSeed() })}>
          Grow another
        </button>
        <button type="button" className={s.act} onClick={() => set({ seed: randomSeed(), sp: any(SPECIES_IDS), spot: any(GROUND_IDS), fx: any(EFFECT_IDS) })}>
          Surprise me
        </button>
        <button type="button" className={s.act} onClick={() => setShots((n) => n + 1)}>
          Save PNG
        </button>
        <button type="button" className={s.act} onClick={() => download(`fvc-${species}-${seed}.svg`, new Blob([cultureStill({ seed, species, spot })], { type: 'image/svg+xml' }))}>
          Save SVG
        </button>
      </div>
    </Tool>
  );
}

/** An open plate: click to plant, watch colonies meet. */
export function Colony() {
  const [st, set] = useUrlState({ seed: 7, sp: 'rod', ink: 'acid', fx: 'none' }, true);
  const [drops, setDrops] = useState(0);
  const effect = pick(st.fx, EFFECT_IDS, 'none');
  const seed = posInt(st.seed, 7);
  const species = pick(st.sp, SPECIES_IDS, 'rod');
  const ink = pick(st.ink, INKS, 'acid');
  return (
    <Tool
      name="Colony"
      intro="An open plate. Click anywhere on it to plant a cell. It splits, and splits again, until the colonies meet. When it is full, take a fresh plate."
      seed={seed}
      view={<CultureCanvas kind="dish" effect={effect} plant drops={drops} seed={seed} species={species} ink={GROUNDS[ink]} label={`A plate of ${SPECIES_INFO[species].name.toLowerCase()} colonies; click to plant a cell`} />}
    >
      <SpeciesPicks value={species} onPick={(sp) => set({ sp })} />
      <Swatches label="Tracking" value={ink} options={INKS} onPick={(v) => set({ ink: v })} />
      <EffectPicks value={effect} onPick={(fx) => set({ fx })} />
      <div className={s.actions}>
        <button type="button" className={s.act} onClick={() => setDrops((n) => n + 1)}>
          Plant a cell
        </button>
        <button type="button" className={s.act} onClick={() => set({ seed: randomSeed() })}>
          Fresh plate
        </button>
      </div>
    </Tool>
  );
}

/** Your words, grown like the FVC on the home page. */
export function Mutator() {
  const [st, set] = useUrlState({ t: 'FAT VIRUS', seed: 1, sp: 'rod', ink: 'acid', fx: 'none' }, true);
  const effect = pick(st.fx, EFFECT_IDS, 'none');
  const text = cleanWord(String(st.t));
  const seed = posInt(st.seed, 1);
  const species = pick(st.sp, WRITERS, 'rod');
  const ink = pick(st.ink, INKS, 'acid');
  return (
    <Tool
      name="Mutator"
      intro="Type a word and bacteria grow into it. Once it is full they swim off and start again."
      seed={seed}
      view={<CultureCanvas kind="word" effect={effect} text={text} seed={seed} species={species} ink={GROUNDS[ink]} label={`Bacteria growing into the word ${text || 'nothing yet'}`} />}
    >
      <div className={s.group}>
        <label htmlFor="mut-in">Your word</label>
        <input id="mut-in" className={s.input} type="text" maxLength={20} value={text} autoComplete="off" spellCheck={false} onChange={(e) => set({ t: cleanWord(e.target.value) })} />
      </div>
      <SpeciesPicks value={species} options={WRITERS} onPick={(sp) => set({ sp })} />
      <Swatches label="Tracking" value={ink} options={INKS} onPick={(v) => set({ ink: v })} />
      <EffectPicks value={effect} onPick={(fx) => set({ fx })} />
      <div className={s.actions}>
        <button type="button" className={s.act} onClick={() => set({ seed: randomSeed() })}>
          Grow it again
        </button>
      </div>
    </Tool>
  );
}

/** A record patterned with colonies. */
export function PressingPlant() {
  const [st, set] = useUrlState({ seed: 12, sp: 'rod', base: 'black', pal: 'outbreak' }, true);
  const seed = posInt(st.seed, 12);
  const species = pick(st.sp, SPECIES_IDS, 'rod');
  const base = pick(st.base, Object.keys(VINYL_BASES) as BaseName[], 'black');
  const pal = pick(st.pal, Object.keys(VINYL_PALETTES) as PalName[], 'outbreak');
  return (
    <Tool
      name="Pressing Plant"
      intro="Presses a 12-inch with colonies in the wax. No two copies are the same."
      seed={seed}
      ground={color.greyDark}
      view={
        <div className={s.record}>
          <CultureRecord seed={seed} species={species} base={base} pal={pal} />
        </div>
      }
    >
      <SpeciesPicks value={species} onPick={(sp) => set({ sp })} />
      <Picks label="Vinyl" value={base} options={Object.keys(VINYL_BASES) as BaseName[]} name={cap} onPick={(v) => set({ base: v })} />
      <Picks label="Inks" value={pal} options={Object.keys(VINYL_PALETTES) as PalName[]} name={(v) => VINYL_PALETTES[v].n} onPick={(v) => set({ pal: v })} />
      <div className={s.actions}>
        <button type="button" className={s.act} onClick={() => set({ seed: randomSeed(999) })}>
          Press another
        </button>
      </div>
    </Tool>
  );
}
