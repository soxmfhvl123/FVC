import { color } from '@fvc/engine';
import { ImageResponse } from 'next/og';

/** Plain acid green, like the favicon. Served as /icons/apple-touch-icon.png (static export). */
export const dynamic = 'force-static';

export function GET() {
  return new ImageResponse(<div style={{ width: '100%', height: '100%', background: color.acid }} />, { width: 180, height: 180 });
}
