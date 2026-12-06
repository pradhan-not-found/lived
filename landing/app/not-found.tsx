import type { Metadata } from 'next';
import Link from 'next/link';
import { NotFoundDots } from '@/components/GLEffects';

export const metadata: Metadata = { title: 'Page not found — Lived' };

export default function NotFound() {
  return (
    <main className="nf">
      <NotFoundDots />
      <h1 className="nf-code">
        <span className="nf-four">4</span>
        <span className="nf-four nf-zero">
          0
          <span className="nf-inside">
            <span className="nf-title">This day doesn’t exist.</span>
            <Link href="/" prefetch={false} className="nf-home">
              Back to Lived
            </Link>
          </span>
        </span>
        <span className="nf-four">4</span>
      </h1>
    </main>
  );
}
