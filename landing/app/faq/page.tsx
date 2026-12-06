import type { Metadata } from 'next';
import Link from 'next/link';
import { APPLE, TopBar } from '@/components/Brand';
import { FAQ } from '@/components/faq';
import { DotField } from '@/components/GLEffects';
import { APP_ID, breadcrumbs, JsonLd, SITE_URL } from '@/components/seo';

const DESCRIPTION = 'Answers about Lived, the free, minimalist app that shows your day, month, year and life as dots: features, widgets, privacy and how to install it.';

export const metadata: Metadata = {
  title: 'Frequently asked questions',
  description: DESCRIPTION,
  alternates: { canonical: '/faq/' },
  openGraph: { title: 'Frequently asked questions — Lived', description: DESCRIPTION, url: '/faq/' },
};

export default function Faq() {
  const faqPage = {
    '@type': 'FAQPage',
    '@id': `${SITE_URL}/faq/#faq`,
    url: `${SITE_URL}/faq/`,
    name: 'Frequently asked questions about Lived',
    about: { '@id': APP_ID },
    mainEntity: FAQ.map((f) => ({
      '@type': 'Question',
      name: f.q,
      acceptedAnswer: { '@type': 'Answer', text: f.a },
    })),
  };
  return (
    <div className="rel-page">
      <JsonLd graph={[faqPage, breadcrumbs([['Lived', '/'], ['FAQ', '/faq/']])]} />
      <DotField />
      <TopBar page="faq" />
      <main className="rel">
        <header className="rel-head">
          <h1>Questions</h1>
          <p className="rel-sub">Everything to know about Lived.</p>
        </header>

        <div className="rel-card faq">
          {FAQ.map((f) => (
            <section key={f.id} id={f.id} className="faq-item">
              <h2>{f.q}</h2>
              <p>{f.a}</p>
            </section>
          ))}
        </div>

        <p className="rel-foot-note">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d={APPLE} /></svg>
          Android 7.0 or later. iPhone is coming soon. <Link href="/" prefetch={false} className="faq-home">Get Lived</Link>
        </p>
      </main>
      <footer className="rel-foot">© {new Date().getFullYear()} Lived</footer>
    </div>
  );
}
