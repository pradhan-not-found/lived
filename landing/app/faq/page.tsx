import type { Metadata } from 'next';
import { TopBar } from '@/components/Brand';
import { FAQ } from '@/components/faq';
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
      <TopBar page="faq" />
      <main className="rel rel-wide">
        <header className="rel-head">
          <h1>Questions</h1>
          <p className="rel-sub">Everything to know about Lived.</p>
        </header>

        <div className="qa-list">
          {FAQ.map((f, i) => (
            <details key={f.id} id={f.id} className="qa" open={i === 0}>
              <summary>
                <h2>{f.q}</h2>
                <span className="qa-icon" aria-hidden="true" />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </div>
      </main>
    </div>
  );
}
