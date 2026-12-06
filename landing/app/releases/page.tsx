import type { Metadata } from 'next';
import { APPLE, TopBar } from '@/components/Brand';
import { DotField } from '@/components/GLEffects';
import { breadcrumbs, JsonLd } from '@/components/seo';

export const metadata: Metadata = {
  title: 'Releases',
  description: 'Every version of Lived, and what changed in each.',
  alternates: { canonical: '/releases/' },
  openGraph: { title: 'Releases — Lived', description: 'Every version of Lived, and what changed in each.', url: '/releases/' },
};

type Release = { id: number; tag_name: string; name: string | null; body: string | null; html_url: string; published_at: string; prerelease: boolean; draft: boolean };

/** Fetched when the site is built. */
async function getReleases(): Promise<Release[]> {
  try {
    const res = await fetch('https://api.github.com/repos/pradhan-not-found/lived/releases?per_page=30', {
      headers: {
        Accept: 'application/vnd.github+json',
        ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}),
      },
    });
    if (!res.ok) return [];
    const all = (await res.json()) as Release[];
    return all.filter((r) => !r.draft);
  } catch {
    return [];
  }
}

const fmtDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

/** Just enough Markdown for release notes: lists, bold, links. Download links are left out: downloads live on the home page. */
function Notes({ body }: { body: string }) {
  const inline = (t: string) =>
    t.split(/(\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\)|https?:\/\/\S+)/g).map((part, i) => {
      const bold = part.match(/^\*\*(.+)\*\*$/);
      if (bold) return <b key={i}>{inline(bold[1])}</b>;
      const link = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (link) return <a key={i} href={link[2]}>{link[1]}</a>;
      if (/^https?:\/\//.test(part)) return <a key={i} href={part}>{part.replace(/^https:\/\/github\.com\/[^/]+\/[^/]+\//, '')}</a>;
      return part;
    });
  const text = body
    .replace(/### Download[\s\S]*?(?=\n## |\n### (?!Download)|$)/, '')
    .replace(/\*\*Full Changelog\*\*.*$/m, '')
    .replace(/^.*\.apk.*$/gim, '')
    .trim();
  const blocks: React.ReactNode[] = [];
  let list: string[] = [];
  const flush = () => {
    if (list.length) blocks.push(<ul key={blocks.length}>{list.map((l, i) => <li key={i}>{inline(l)}</li>)}</ul>);
    list = [];
  };
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) { flush(); continue; }
    const li = line.match(/^[-*]\s+(.*)$/);
    if (li) { list.push(li[1]); continue; }
    flush();
    const h = line.match(/^#{1,4}\s+(.*)$/);
    blocks.push(h ? <h4 key={blocks.length}>{inline(h[1])}</h4> : <p key={blocks.length}>{inline(line)}</p>);
  }
  flush();
  return blocks.length ? <div className="notes">{blocks}</div> : null;
}

export default async function Releases() {
  const releases = await getReleases();
  const latest = releases.find((r) => !r.prerelease);
  return (
    <div className="rel-page">
      <JsonLd graph={[breadcrumbs([['Lived', '/'], ['Releases', '/releases/']])]} />
      <DotField />
      <TopBar page="releases" />
      <main className="rel">
        <header className="rel-head">
          <h1>Releases</h1>
          <p className="rel-sub">Every version of Lived, newest first.</p>
        </header>

        {releases.length === 0 ? (
          <div className="rel-card rel-empty">The first release is on its way.</div>
        ) : (
          <ol className="rel-card">
            {releases.map((r) => (
              <li key={r.id} className="rel-item" id={r.tag_name}>
                <div className="rel-row">
                  <span className="rel-version">
                    {r.tag_name.replace(/^v/, '')}
                    {r === latest ? <span className="tag tag-latest">Latest</span> : null}
                  </span>
                  <time dateTime={r.published_at}>{fmtDate(r.published_at)}</time>
                </div>
                {r.body ? <Notes body={r.body} /> : null}
              </li>
            ))}
          </ol>
        )}
        <p className="rel-foot-note">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor" aria-hidden="true"><path d={APPLE} /></svg>
          Android 7.0 or later. iPhone is coming soon.
        </p>
      </main>
      <footer className="rel-foot">© {new Date().getFullYear()} Lived</footer>
    </div>
  );
}
