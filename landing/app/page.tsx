import { ANDROID, ANDROID_URL, APPLE, TopBar } from '@/components/Brand';
import { DotField } from '@/components/GLEffects';
import { HeroPhone } from '@/components/Live';
import { app, getReleaseInfo, JsonLd, organization, website } from '@/components/seo';

export default async function Home() {
  const releases = await getReleaseInfo();
  return (
    <div className="page">
      <JsonLd graph={[organization, website, app(releases)]} />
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
