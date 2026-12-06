import { ANDROID, ANDROID_URL, APPLE, TopBar } from '@/components/Brand';
import { DotField } from '@/components/GLEffects';
import { HeroPhone } from '@/components/Live';
import { SITE_URL } from './layout';

/** Latest version number, read when the site is built. */
async function latestVersion(): Promise<string | undefined> {
  try {
    const res = await fetch('https://api.github.com/repos/pradhan-not-found/lived/releases/latest', {
      headers: { Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) },
    });
    if (!res.ok) return undefined;
    return ((await res.json()) as { tag_name: string }).tag_name.replace(/^v/, '');
  } catch {
    return undefined;
  }
}

/** Structured data: tells search and answer engines exactly what Lived is. */
function jsonLd(version?: string) {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: 'Lived',
        description: 'Every dot is a day you lived.',
        inLanguage: 'en',
      },
      {
        '@type': 'MobileApplication',
        '@id': `${SITE_URL}/#app`,
        name: 'Lived',
        alternateName: 'Lived — Every dot is a day you lived',
        description:
          'Lived is a free, minimal app that shows your day, month, year and life as dots. White dots are time already lived; dark dots are time ahead. It includes a Home Screen widget and works without an account.',
        url: `${SITE_URL}/`,
        image: `${SITE_URL}/opengraph-image.png`,
        screenshot: `${SITE_URL}/opengraph-image.png`,
        applicationCategory: 'LifestyleApplication',
        operatingSystem: 'Android 7.0 or later',
        downloadUrl: ANDROID_URL,
        installUrl: ANDROID_URL,
        ...(version ? { softwareVersion: version } : {}),
        isAccessibleForFree: true,
        offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
        featureList: [
          'Day, month, year and life views as dot grids',
          'Shows time passed as a percentage or as time left',
          'Touch any dot to see its exact date',
          'Home Screen widget',
          'Light, dark and system appearance',
          'No account, no ads, no tracking; data stays on the phone',
        ],
        isPartOf: { '@id': `${SITE_URL}/#website` },
      },
    ],
  };
}

export default async function Home() {
  const version = await latestVersion();
  return (
    <div className="page">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd(version)).replace(/</g, `${String.fromCharCode(92)}u003c`) }} />
      <DotField />
      <TopBar />

      <main className="main">
        <section className="copy">
          <h1>
            Every dot is a{' '}
            <br />
            day you lived.
          </h1>
          <div className="dls">
            <a className="dl" href={ANDROID_URL} download>
              <svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true">
                <path d={ANDROID} />
              </svg>
              <span>
                <small>Download for</small>
                Android
              </span>
            </a>
            <span className="dl dl-soon" aria-disabled="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor" aria-hidden="true">
                <path d={APPLE} />
              </svg>
              <span>
                <small>Coming soon</small>
                iPhone
              </span>
            </span>
          </div>
        </section>

        <section className="stage" aria-label="Lived on the Lock Screen">
          <HeroPhone />
        </section>
      </main>
    </div>
  );
}
