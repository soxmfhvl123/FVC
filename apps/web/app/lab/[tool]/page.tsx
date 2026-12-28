import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { Footer } from '@/components/fvc/Footer';
import { TopBar } from '@/components/fvc/TopBar';
import s from '@/components/lab/lab.module.css';
import { LabTool } from '../LabTool';
import { TOOLS } from '../tools';

export function generateStaticParams() {
  return TOOLS.map((t) => ({ tool: t.id }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ tool: string }> }): Promise<Metadata> {
  const { tool } = await params;
  const t = TOOLS.find((x) => x.id === tool);
  return t ? { title: `${t.name} — FVC Lab`, description: `${t.blurb}` } : {};
}

export default async function ToolPage({ params }: { params: Promise<{ tool: string }> }) {
  const { tool } = await params;
  const t = TOOLS.find((x) => x.id === tool);
  if (!t) notFound();
  const others = TOOLS.filter((x) => x.id !== t.id);
  return (
    <>
      <TopBar current="/lab" />
      <main id="main">
        <Suspense>
          <LabTool id={t.id} />
        </Suspense>
        <nav aria-label="Other tools" className={s.others}>
          <Link href="/lab">Lab</Link>
          {others.map((o) => (
            <Link key={o.id} href={`/lab/${o.id}`}>
              {o.name}
            </Link>
          ))}
        </nav>
      </main>
      <Footer />
    </>
  );
}
