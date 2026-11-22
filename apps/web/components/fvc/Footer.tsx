import { SiteFooter } from '@/components/site/Site';

/** Footer for every page. `seed` / `spot` stay for old call sites; the quiet footer has no art. */
export function Footer(props: { seed?: number; spot?: string }) {
  void props;
  return <SiteFooter />;
}
