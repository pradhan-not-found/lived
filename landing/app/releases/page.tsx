import type { Metadata } from 'next';
import { ANDROID, APPLE, TopBar } from '@/components/Brand';
import { DotField } from '@/components/GLEffects';

export const metadata: Metadata = {
  title: 'Releases — Lived',
  description: 'Download Lived for Android. Every version, with notes and checksums.',
};

type Asset = { name: string; size: number; browser_download_url: string; download_count: number };
type Release = { id: number; tag_name: string; name: string | null; body: string | null; html_url: string; published_at: string; prerelease: boolean; draft: boolean; assets: Asset[] };

/** Fetched when the site is built; the release workflow rebuilds the site after each release. */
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
const fmtSize = (b: number) => (b > 1e6 ? `${(b / 1e6).toFixed(1)} MB` : `${Math.round(b / 1e3)} KB`);

/** Just enough Markdown for release notes: headings, lists, bold, links. Drops the download block we already show. */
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
            <li className="rel-row rel-row-head" aria-hidden="true">
              <span>Version</span>
              <span>Released</span>
              <span>Size</span>
              <span />
            </li>
            {releases.map((r) => {
              const apk = r.assets.find((a) => a.name === 'lived.apk') ?? r.assets.find((a) => a.name.endsWith('.apk'));
              const version = r.tag_name.replace(/^v/, '');
              return (
                <li key={r.id} className="rel-item" id={r.tag_name}>
                  <div className="rel-row">
                    <span className="rel-version">
                      {version}
                      {r === latest ? <span className="tag tag-latest">Latest</span> : null}
                    </span>
                    <time dateTime={r.published_at}>{fmtDate(r.published_at)}</time>
                    <span className="rel-size">{apk ? fmtSize(apk.size) : '—'}</span>
                    {apk ? (
                      <a className="rel-dl" href={apk.browser_download_url} download aria-label={`Download Lived ${version} for Android`}>
                        <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true"><path d={ANDROID} /></svg>
                        Download
                      </a>
                    ) : (
                      <span />
                    )}
                  </div>
                  {r.body ? <Notes body={r.body} /> : null}
                </li>
              );
            })}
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
