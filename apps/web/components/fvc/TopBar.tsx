import { SiteHeader } from '@/components/site/Site';

/** Header for every inner page (the quiet dark shell). */
export function TopBar({ current }: { current?: string }) {
  return <SiteHeader current={current} />;
}
