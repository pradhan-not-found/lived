import type { Metadata } from 'next';
import { ANDROID, TopBar } from '@/components/Brand';
import { breadcrumbs, getReleaseInfo, JsonLd } from '@/components/seo';

const DESCRIPTION = 'Every version of Lived, and what changed in each.';

export const metadata: Metadata = {
  title: 'Releases',
  description: DESCRIPTION,
  alternates: { canonical: '/releases/' },
  openGraph: { title: 'Releases — Lived', description: DESCRIPTION, url: '/releases/' },
};

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });

/** Splits release notes into a headline and paragraphs. Download links are left out: downloads live on the home page. */
function parse(body: string, version: string) {
  const lines = body
    .replace(/### Download[\s\S]*?(?=\n## |\n### (?!Download)|$)/, '')
    .replace(/\*\*Full Changelog\*\*.*$/m, '')
    .replace(/^.*\.apk.*$/gim, '')
    .split(/\r?\n/)
    .map((l) => l.trim());
  let title = '';
  const paras: string[] = [];
  let bullets: string[] = [];
  const flush = () => {
    if (bullets.length) paras.push(bullets.join(' '));
    bullets = [];
  };
  for (const line of lines) {
    if (!line) { flush(); continue; }
    const h = line.match(/^#{1,4}\s+(.*)$/);
    if (h) { flush(); if (!title) title = h[1]; continue; }
    const li = line.match(/^[-*]\s+(.*)$/);
    if (li) { bullets.push(/[.!?]$/.test(li[1]) ? li[1] : `${li[1]}.`); continue; }
    flush();
    paras.push(line);
  }
  flush();
  return { title: title || `Lived ${version}`, paras };
}

/** **bold** and [links](url) inside a paragraph. */
const inline = (t: string) =>
  t.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g).map((part, i) => {
    const bold = part.match(/^\*\*(.+)\*\*$/);
    if (bold) return <b key={i}>{bold[1]}</b>;
    const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (link) return <a key={i} href={link[2]}>{link[1]}</a>;
    return part;
  });

export default async function Releases() {
  const releases = await getReleaseInfo();
  return (
    <div className="rel-page">
      <JsonLd graph={[breadcrumbs([['Lived', '/'], ['Releases', '/releases/']])]} />
      <TopBar page="releases" />
      <main className="rel rel-wide">
        <header className="rel-head">
          <h1>Releases</h1>
          <p className="rel-sub">{DESCRIPTION}</p>
        </header>

        {releases.length === 0 ? (
          <p className="cl-empty">The first release is on its way.</p>
        ) : (
          <ol className="cl">
            {releases.map((r, index) => {
              const { title, paras } = parse(r.body, r.version);
              return (
                <li key={r.tag} id={r.tag} className="cl-item">
                  <div className="cl-meta">
                    <span className="cl-tags">
                      <span className="cl-pill">
                        <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-hidden="true"><path d={ANDROID} /></svg>
                        {r.version}
                      </span>
                      {index === 0 ? <span className="cl-latest">Latest</span> : null}
                    </span>
                    {r.published ? <time dateTime={r.published}>{fmtDate(r.published)}</time> : null}
                  </div>
                  <article className="cl-body">
                    <h2>{title}</h2>
                    {paras.map((p, i) => <p key={i}>{inline(p)}</p>)}
                  </article>
                </li>
              );
            })}
          </ol>
        )}
      </main>
    </div>
  );
}
