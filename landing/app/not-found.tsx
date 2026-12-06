import type { Metadata } from 'next';
import Link from 'next/link';

export const metadata: Metadata = { title: 'Page not found — Lived' };

/** The "0": a ring of days, big enough to hold the message. */
function Ring() {
  // Dots spaced evenly along the oval's length, not by angle, so none crowd together.
  const n = 44, rx = 30.5, ry = 46.5, steps = 2000;
  const pts: [number, number][] = [];
  let len = 0;
  const acc: number[] = [0];
  for (let i = 1; i <= steps; i++) {
    const a0 = ((i - 1) / steps) * Math.PI * 2, a1 = (i / steps) * Math.PI * 2;
    len += Math.hypot(rx * (Math.cos(a1) - Math.cos(a0)), ry * (Math.sin(a1) - Math.sin(a0)));
    acc.push(len);
  }
  for (let k = 0, j = 0; k < n; k++) {
    const target = (k / n) * len;
    while (acc[j + 1] < target) j++;
    const a = (j / steps) * Math.PI * 2;
    pts.push([34 + Math.cos(a) * rx, 50 + Math.sin(a) * ry]);
  }
  return (
    <svg className="nf-ring" viewBox="0 0 68 100" aria-hidden="true">
      {pts.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="2.1" fill="currentColor" />)}
    </svg>
  );
}

export default function NotFound() {
  return (
    <main className="nf">
      <h1 className="nf-code">
        <span className="nf-four">4</span>
        <span className="nf-zero">
          <span className="sr">0</span>
          <Ring />
          <span className="nf-inside">
            <i className="nf-live" aria-hidden="true" />
            <span className="nf-title">This day doesn’t exist.</span>
            <span className="nf-sub">The page you’re looking for isn’t here.</span>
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
