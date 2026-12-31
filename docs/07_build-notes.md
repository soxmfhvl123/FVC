# 07 — Build Notes (what was built, what differs, what is left)

Site: `apps/web` (Next.js 16 App Router + TypeScript, CSS Modules + `design/tokens/tokens.css`, `@fvc/engine` workspace package).
Run from the repo root: `npm run dev` / `npm run build` / `npm run lint` / `npm run typecheck`.

## Milestones (docs/05) — status

| | Status | Checked |
|---|---|---|
| M0 Setup | done | engine `npm test` 7/7 · `next build` clean (37 static pages, no warnings) · germs render server-side |
| M1 Components | done | all in `components/fvc/*`; side-by-side sheet at `/dev/components` (404 in production unless `FVC_DEV_PAGES=true`) · no console errors |
| M2 Home | done | sections 1–10 · timers pause off-screen (IntersectionObserver) and stop with reduced motion · 390px: no horizontal scroll |
| M3 Strains | done | `/strains` (type + format filters, newest first) · `/strains/[id]` (cover, specimen label, tracklist, vinyl, links, share, related) · OG image per strain · `generateStaticParams` — a new object in `content/strains.json` adds a page + OG image with no code change |
| M4 Lab | done | `/lab` hub + 4 tool pages · every control from the Lab board · state in the URL (`?seed=&eyes=&n=&inks=&spot=`, `?seed=&base=&pal=`, `?seed=&pal=`, `?t=&seed=`); reloading the URL reproduces the output (a Mutator link with `seed` opens frozen) |
| M5 Banners & posters | done | all six banners (1 s mutate, Shuffle, Freeze) · `/outbreaks`, `/outbreaks/[id]` with `Poster` (golova / creatura / noise) filled from `outbreaks.json` |
| M6 Forms | built, **not connected** | `/submit` + `/api/submit` (zod, honeypot, rate limit, errors announced via `role=alert` + per-field `aria-describedby`) · `/spread-report` + `/api/spread`. Delivery waits on providers (Q4, Q5) — see Env |
| M7 Quality | partly verified | real buttons/labels, focus styles, `aria-label` on mutating text, no white on acid/yellow, reduced motion respected, art pre-rendered on the server. **Lighthouse not run yet** (see below) |
| M8 Launch | pending | favicon (pixel C on coral) + app icon (germ on ink) + OG done. Vercel project, domain, analytics need your accounts |

## Decisions and deviations

- **Fonts are loaded from the Google Fonts stylesheet, not `next/font`.** The engine rasterises letters with `900 300px Archivo` and draws `<text font-family="Grenze Gotisch">`; `next/font` renames families, which would silently break every mutating letter. (`docs/05` M0 asked for `next/font`.)
- **Drafts are hidden** (`status: "draft"`). Only real releases (FVC-001, `live`) appear; preview drafts with `FVC_SHOW_DRAFTS=true`.
- **Hero germ = latest strain's seed** (Q8 default). The live pointer eyes (`HERO_EYES`) are drawn for seed 7 only; any other seed keeps its own generated eyes.
- **Cover templates are data-driven.** The canvas covers c1–c4 hard-code seeds; here each template takes the strain's seed / spot / eyes, keeping the canvas germ settings per template (`COVER_GERM` in `components/fvc/Cover.tsx`).
- **Footer NavTable** adds `FVC Lab` and `Spread Report`; `Instagram` is hidden until `site.social.instagram` is set (Q6).
- **Inner pages get a compact TopBar** (the canvas only shows the home page, which keeps its hero corners and no bar).
- **Forms never pretend to send.** Without provider env vars they log in development and answer "not open yet" (503) in production.
- **Mutator text** is limited to `A–Z 0–9 space . ! ? & -` so every character has a glyph.

## Env (all optional) — `apps/web/.env.example`

`FVC_SHOW_DRAFTS` · `NEXT_PUBLIC_SUBMIT_ENDPOINT` · `NEXT_PUBLIC_SPREAD_ENDPOINT`

## Left to do

1. **Lighthouse** (M7 “Done when”): run against a production build, e.g.
   `npm run build && npm run start` then `npx lighthouse http://localhost:3000 --view` and the same for `/strains/FVC-007`.
2. **M8**: create the Vercel project (root `apps/web`, install from the repo root), add `fvc.ai.kr` (A `76.76.21.21` / CNAME `cname.vercel-dns.com` — use the values Vercel shows), enable Vercel Analytics (Q9).
3. Decide Q4 (submission email provider) and Q5 (newsletter provider), then set the env vars.
4. Replace placeholders in `content/*.json` (Q1) — no code changes needed.

## Update — GitHub Pages (static export)

fvc.ai.kr stays on GitHub Pages (decided 2026-11-15), so the site is built with `output: 'export'` + `trailingSlash: true` and deployed by `.github/workflows/pages.yml`.
- Route Handlers are gone: forms validate in the browser and POST to `NEXT_PUBLIC_SUBMIT_ENDPOINT` / `NEXT_PUBLIC_SPREAD_ENDPOINT` (repo Variables). Unset → "opens soon".
- OG cards are real files: `/og/site.png`, `/og/FVC-###.png`; app icon `/icons/apple-touch-icon.png`.
- `/dev/components` exports as a 404 page.
- One-time setup: Settings → Pages → Source = **GitHub Actions**.

## Update — type and tone (2026-11-15)

- Info typeface is now **Instrument Sans** (pairs with Instrument Serif); `tokens.css` / `tokens.json` updated. DM Mono stays for numbers only.
- Removed template tells: tracked mono caps labels, `→` / `↗` arrows, `▮` separators in running UI, outlined caps buttons. CTAs are underlined words; cards play the strain directly.
- Hero: the big germ floats (13 s loop), the small one wanders the top band (38 s); both stop with reduced motion.

## Update — FVC-003 is grown with the Colony tool (2026-11-16)

- New `coverStyle: "colony"` + optional `palette` (`robotron` | `one-ink` | `night`, the Lab Colony palettes). Cover, home hero, card and OG image are the packed-circle colony of the strain's seed.
- Hero colony floats and pulses like the hero germ; its pupils follow the pointer (`ColonyEyes`, sharing `useGaze` with `HeroEyes`). Night falls back to Robotron on the paper hero.
- The strain page links to `/lab/colony/?seed=&pal=`, which reproduces the exact cover.
- Shared code lives in `components/fvc/Colony.tsx` (the Lab tool uses it too). Engine untouched.
- FVC-003 stays `draft` until its audio arrives.

## Update — FVC Lab v2, L1 "More Germs" (2026-11-16)

Plan: `docs/fvc-lab-v2.md`. Contact sheet: `docs/lab-v2/contact-sheet-9-bodies.jpg`.
- **Engine v1 frozen** in `packages/fvc-engine/src/v1/germ.ts` (`germ()` re-exports it). `test/v1-snapshot.test.ts` checks 495 germs (seeds 1–50 + 417, 2203, 88, 1113, 3009 × 9 settings) + 55 colonies against hashes taken from HEAD 964d606. Seed 2 (#0002 SPECIMEN) has its own test. Every strain has `"engine": 1`.
- **Engine v2** in `src/v2/`: `genome.ts` (one random stream per gene, override per gene, code `B5-S2-E3·Dz-P5-R0`), `genes/body/bodies.ts` (9 bodies as mask fields), `genes/surface.ts` (7), `genes/eyes.ts` (count 0/1/2/3/5/Many × 6 moods), `genes/pattern.ts` (7), `germ2.ts` (layers in order), `rules.ts` (guardrails + `audit`), `name.ts` (species names). Render is Bitmap only for now. Fine grid ≈ 11 ms per germ.
- **Germinator** (`/lab/germinator`): gene rows with Lock + roll-one-gene, Grid adds Micro (200), Inverse ink, species name + genome code in the spec panel and specimen code. URL `?seed=417&g=B5-S2-E3Dz-P5-R0`; `v=1` (or an old link with `?eyes=`) draws with engine v1.
- Lock keeps the gene's *type*; the seed still varies the individual shape (a new seed = a new individual of the same species).
- Not in L1: sliders (FAT/HAIR/EYE/CHAOS exist in the engine, no UI yet), Mutate/Breed/Evolve, keyboard shortcuts, other renders, export.

## Update — FVC-001 v2: CHICAGO / DETROIT (2026-11-17)

- FVC-001 is now an 8-track 12" club record: This Side A — CHICAGO (A1–A4), That Side B — DETROIT (B1–B4). Audio `/audio/fvc-001/a1–b4.mp3` (copied, metadata stripped, not re-encoded). The old six tracks (Side A STRAIN / Side B MUTATION) are off the site; their files remain in git history.
- New optional content fields: `track.bpm` (BPM column shows when any track has one; B4 is beatless → "—"), `sideTitles` (full side headings), `posters` (side posters: looping muted mp4 + still jpg), `vinyl.label: "text"` (type-only paper label in coral, one record per side).
- Pressing Plant gains a `silver` base and an `Acid` splat palette (acid green + metal greys) for this pressing.
- Side posters come from the two Midjourney GIFs (320 px), converted to H.264 at 640 px with nearest-neighbour scaling. They play only on screen and stay on the still frame with reduced motion.

## Update — quiet shell + live Germinator (2026-11-23)

- Home, Releases and release pages use the quiet shell (`components/site/`): grey paper, serif italic names, DM Mono numbers, one coral dot. Home = latest record (title, one line, Play, the two side posters as overlapping sleeves, small live-eyed germ) → tracks → catalogue rows → Lab list. Header and footer are one line each on every page. Old home sections (banners, ticker, manifesto, mini lab, spread meter, dictionary) are no longer used.
- Germinator output and germ covers are alive (`components/lab/LiveGerm.tsx`): the engine redraws the bitmap every frame with `germ2(..., { t })` — body edge wobbles, squashes and leans, fur sways, cilia ripple, flagella swim, halos twinkle (10 fps, 7 above N 110, 5 above N 140). It blinks at uneven gaps (sometimes twice) and pupils follow the pointer or wander. Without `t` the engine output is unchanged. Pupils come from `germ2(..., { livePupils: true })` and are drawn as pixel discs clipped under eyelids; spiral (Dizzy) pupils stay baked. Reduced motion or off screen = the exact still germ.

## Update — FVC-002 v2: RAVE / BEDROOM, live germ covers (2026-11-23)

- FVC-002 is a 7-track 12": This Side A — RAVE (BLEEP, HARDCORE CARRIER, PIRATE, SUNRISE), That Side B — BEDROOM (#0417, #2203, #3009). B4 #0002 was dropped. Audio `/audio/fvc-002/a1–b3.mp3`; the old six-track files left the site.
- `"engine": 2`. Posters can now be live germs: `posters.X.germ = { seed, g, spot }` (engine v2 genome code). Side A: seed 1991 `B7-S0-E3St-P2-R0` acid; side B: seed 1994 `B5-S4-E1Sl-P4-R0` cobalt. They breathe, blink and look around (`LiveGerm`), still with reduced motion.
- Seed titles in engine-2 strains roll a full genome from the seed, so each number is its own species (TrackButton). Catalogue thumbs and the OG card draw the side A germ.
- FVC-001 covers are live germs too (photo posters removed): side A seed 1987 `B0-S0-E2Cu-P0-R0` coral (the original Ttung-gyun shape, for the birthplace record), side B seed 1988 `B2-S5-E1Cu-P2-R0` cobalt (upright double-walled capsule, one eye). `"engine": 2`.

## Redesign: the culture (Dec 2026)

Asked for by the owner: a full redesign, key visual like TouchDesigner blob tracking and particles seen through a microscope, germs multiplying. This replaces the "quiet shell" look and, for covers and the key visual, the "germs are always bitmaps" rule. The Lab, goods, seeded tracks and About use it too (see the end of this section).

- `lib/culture.ts`: seeded simulation, no DOM. Rods creep, grow, divide and push each other; `fvcFood()` is the letters F V C as food, so the colony *becomes* the logo. Phases: grow (up to 17 s), hold (10 s), leave (swim apart, 9 s), again. Six species in `SPECIES`. `Tracker` finds connected colonies and keeps their ids; the numbers on screen are the real id and cell count.
- `components/culture/view.ts`: WebGL2 renderer (bodies + particles, all on the GPU from one cell texture) and the 2D tracking layer. No dependencies.
- `components/culture/CultureCanvas.tsx`: `kind="fvc"` (home) or `kind="cover"`. Pointer pushes cells, music (bass) drives them. Off screen: paused. Reduced motion: one fully grown still.
- Covers: `posters.A/B = { culture: { seed, species, spot }, alt }` in `content/strains.json`. Use a different species per side. Thumbs and social cards are SVG stills from the same simulation at build time.
- Shell: one typeface (Instrument Sans), grey ground, 1px rules, black only for the microscope and player. Colour comes from the releases.
- **Lab** (`components/lab/Tools.tsx`, `lab.module.css`): panel on the left, culture on the right. Germinator = a cover (`?seed&sp&spot&track`, Save SVG), Colony = open plate, click or "Plant a cell" (`?seed&sp&ink`), Mutator = typed words as food (`?t&seed&sp&ink`, `components/culture/word.ts`), Pressing Plant = record patterned with colonies (`?seed&sp&base&pal`, `CultureRecord`). Old links still open: `seed`, `t`, `base`, `pal` and `spot` are read, genome codes (`g`, `v`, `eyes`) are ignored. Cells planted by hand are not in the URL. The engine germ code stays in `packages/fvc-engine` and its tests.
- **Species and effects**: 14 species (`SPECIES` in `lib/culture.ts`; `shape`, `tail`, `hair`, `freq` only change the drawing, the simulation always sees a capsule). Numbered tracks and About use `CORE_SPECIES`, the first six, so new species never change published art. Effects (`?fx=` in Germinator, Colony, Mutator; `components/culture/effects.ts`, shaders in `view.ts`): trails, liquid, contour, halftone, bitmap, heat, scan, mirror. They run after the drawing, so switching does not regrow the colony. Save PNG keeps the effect, Save SVG is the plain cells.
- **Stills** live in `lib/still.ts` (SVG, no DOM): thumbs, OG, goods, records, seeded track icons (`seedPath`).
- **Goods** (`GoodsArt.tsx`): tote with FVC grown in rods, spirillum slipmat, species stickers.
- **Release records** (`CultureRecord`): each side carries the species of its own cover, in the `vinyl` base and palette. **Outbreaks banners** (`Banners.tsx`): slogans grown as words, solid cells on coloured grounds.
- The eyed germ remains only on draft pages, the Outbreak Night poster (draft) and `/dev/components`.
- Same seed, same look, but not the same bytes across JS engines: `Math.sin/cos` differ in the last digits between Node and browsers and the simulation amplifies it. Paths drawn in client components use `suppressHydrationWarning`.

## FVC-004 ROOFTOP (2026-12-29)

- Each side is one continuous mix, so it is one file (`public/audio/fvc-004/side-a.m4a`, AAC 160 kbps, exact seeking) and every track is a cue in it: `audio: "file#t=start,end"`. The player (`parseCue`, `PlayerProvider`) seeks inside the file and moves on to the next track without a gap.
- Titles keep the clock time from the tracklist. Side A is `square` on yellow, side B `star` on black. Artist, genre and text are still placeholders and are not shown.

## Renumbering and city titles (2026-12-29)

- Rooftop moved from FVC-004 to **FVC-003** (audio in `/audio/fvc-003/`), so the public releases run 001, 002, 003. The hidden Colony draft that held 003 is now FVC-004.
- Titles are cities: 001 Chicago / Detroit, 002 London / Sheffield (was Rave / Bedroom), 003 Seoul (was Rooftop).
- The 12" vinyl format and the artist name are no longer shown. The record drawings stay (`vinyl` in strains.json).

## Background playback on phones (2026-12-29)

- Phones and tablets skip the Web Audio graph (iOS suspends it when the screen locks) and play the `<audio>` element directly. The cost: covers do not pulse with the bass there and the Spectrogram button is hidden. Desktop is unchanged.
- Media Session gives the lock screen the title, cover (`/og/<id>-cover.png`), previous/next and a seek bar relative to the track, also for cues inside one file.

## Spectrogram (2026-12-29)

- Opens with the first play (the button closes it), 120px high, printed in the colours of the playing side's cover: `QueueTrack.ground` to its ink (`coverInks`). It is made of that cover's own bacteria (`singleCell`, `QueueTrack.species`): one cell per pitch band and moment, bigger when louder, rocking as it drifts. Still off on phones, narrow windows and with reduced motion.

## Goods photos (2026-12-29)

- `/goods` shows photos (`public/goods/`, paths and alt text in `content/goods.json`) instead of the drawings, and four new items, QG-004 to 007. Names and numbers of those four are proposals: change them in the json only.
- Two shots per item (`GoodsPhotos`): hover or keyboard focus with a mouse, swipe on touch.
- The drawings stay in `GoodsArt.tsx`. The sticker's F reads like a P there; fix it before printing. The photos were made before the products exist: not print files, compare with the real thing later.
- Item numbers are not shown. The line with price and Buy appears once an item has a price or a link.

## Favicon (2026-12-29)

- Plain acid green `#A6FF00`, no mark: `app/icon.svg`, `app/favicon.ico` (16, 32, 48) and the iPhone icon route.
