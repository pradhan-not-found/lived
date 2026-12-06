import { ANDROID_URL } from './Brand';

export const SITE_URL = (process.env.SITE_URL ?? 'https://lived.florii.art').replace(/\/$/, '');
const API = 'https://api.github.com/repos/pradhan-not-found/lived/releases';

export type ReleaseInfo = { tag: string; version: string; published: string; body: string; size?: number };

/** Newest first: compares "1.0.10" above "1.0.9". */
const byVersion = (a: ReleaseInfo, b: ReleaseInfo) => {
  const pa = a.version.split('.').map(Number);
  const pb = b.version.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pb[i] ?? 0) !== (pa[i] ?? 0)) return (pb[i] ?? 0) - (pa[i] ?? 0);
  return 0;
};

/** The release notes kept in the repo (.github/release-notes/v*.md), used when GitHub cannot be reached. */
async function fromRepo(): Promise<ReleaseInfo[]> {
  try {
    const { readdir, readFile } = await import('node:fs/promises');
    const path = await import('node:path');
    const dir = path.resolve(process.cwd(), '..', '.github', 'release-notes');
    const files = (await readdir(dir)).filter((f) => /^v\d+\.\d+\.\d+\.md$/.test(f));
    const all = await Promise.all(
      files.map(async (f) => {
        const tag = f.replace(/\.md$/, '');
        return { tag, version: tag.slice(1), published: '', body: await readFile(path.join(dir, f), 'utf8') };
      }),
    );
    return all.sort(byVersion);
  } catch {
    return [];
  }
}

/**
 * Every published release, newest first, read when the site is built. GitHub allows only a few
 * requests an hour without a key, so set GITHUB_TOKEN where the site is built; if GitHub still
 * cannot be reached, the notes in the repo are used, so the page is never empty.
 */
export async function getReleaseInfo(): Promise<ReleaseInfo[]> {
  try {
    const res = await fetch(`${API}?per_page=30`, {
      headers: { Accept: 'application/vnd.github+json', ...(process.env.GITHUB_TOKEN ? { Authorization: `Bearer ${process.env.GITHUB_TOKEN}` } : {}) },
    });
    if (!res.ok) return fromRepo();
    const all = (await res.json()) as { tag_name: string; published_at: string; body: string | null; draft: boolean; prerelease: boolean; assets: { name: string; size: number }[] }[];
    const list = all
      .filter((r) => !r.draft && !r.prerelease)
      .map((r) => ({
        tag: r.tag_name,
        version: r.tag_name.replace(/^v/, ''),
        published: r.published_at,
        body: r.body ?? '',
        size: r.assets.find((a) => a.name === 'lived.apk')?.size,
      }));
    return list.length ? list : fromRepo();
  } catch {
    return fromRepo();
  }
}

export const ORG_ID = `${SITE_URL}/#organization`;
export const SITE_ID = `${SITE_URL}/#website`;
export const APP_ID = `${SITE_URL}/#app`;

export const organization = {
  '@type': 'Organization',
  '@id': ORG_ID,
  name: 'Lived',
  url: `${SITE_URL}/`,
  logo: { '@type': 'ImageObject', url: `${SITE_URL}/apple-icon.png`, width: 180, height: 180 },
};

export const website = {
  '@type': 'WebSite',
  '@id': SITE_ID,
  url: `${SITE_URL}/`,
  name: 'Lived',
  description: 'Every dot is a day you lived.',
  inLanguage: 'en',
  publisher: { '@id': ORG_ID },
};

/** The app itself, with its latest version and dates when known. */
export function app(releases: ReleaseInfo[]) {
  const latest = releases[0];
  const first = releases[releases.length - 1];
  return {
    '@type': 'MobileApplication',
    '@id': APP_ID,
    name: 'Lived',
    alternateName: 'Lived — Every dot is a day you lived',
    description:
      'Lived is a free, minimalist app that shows your day, month, year and life as dots. White dots are time already lived; dark dots are time still ahead. It has a Home Screen widget, works without an account and keeps everything on your phone.',
    url: `${SITE_URL}/`,
    image: `${SITE_URL}/opengraph-image.png`,
    screenshot: `${SITE_URL}/opengraph-image.png`,
    applicationCategory: 'LifestyleApplication',
    applicationSubCategory: 'Minimalist productivity',
    operatingSystem: 'Android 7.0 or later',
    softwareRequirements: 'Android 7.0 or later',
    downloadUrl: ANDROID_URL,
    installUrl: ANDROID_URL,
    inLanguage: 'en',
    isAccessibleForFree: true,
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD', availability: 'https://schema.org/InStock' },
    keywords: 'minimal app, minimalist app, life in dots, year progress, life calendar, days left, Home Screen widget',
    featureList: [
      'Day, month, year and life views as dot grids',
      'Progress as a percentage or as time left',
      'Touch any dot to see its exact date',
      'Home Screen widget',
      'Light, dark and system appearance',
      'No account, no ads, no tracking; data stays on the phone',
    ],
    publisher: { '@id': ORG_ID },
    author: { '@id': ORG_ID },
    ...(latest
      ? {
          softwareVersion: latest.version,
          ...(latest.published ? { dateModified: latest.published } : {}),
          releaseNotes: `${SITE_URL}/releases/#${latest.tag}`,
          ...(latest.size ? { fileSize: `${Math.round(latest.size / 1e6)} MB` } : {}),
        }
      : {}),
    ...(first?.published ? { datePublished: first.published } : {}),
  };
}

export function breadcrumbs(items: [name: string, path: string][]) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: `${SITE_URL}${path}` })),
  };
}

/** Embeds structured data safely: "<" is escaped so the JSON can never close the script tag. */
export function JsonLd({ graph }: { graph: object[] }) {
  const json = JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, `${String.fromCharCode(92)}u003c`);
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />;
}
