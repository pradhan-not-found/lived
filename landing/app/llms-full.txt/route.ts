import { ANDROID_URL } from '@/components/Brand';
import { FAQ } from '@/components/faq';
import { getReleaseInfo, SITE_URL } from '@/components/seo';

export const dynamic = 'force-static';

const clean = (body: string) =>
  body
    .replace(/### Download[\s\S]*?(?=\n## |\n### (?!Download)|$)/, '')
    .replace(/\*\*Full Changelog\*\*.*$/m, '')
    .replace(/^.*\.apk.*$/gim, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

/** Everything an AI assistant needs to answer questions about Lived, in one file. */
export async function GET() {
  const releases = await getReleaseInfo();
  const day = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const text = `# Lived

> Lived is a free, minimalist app that shows your day, month, year and life as dots. Every dot is a day you lived: white dots are time already lived, dark dots are time still ahead.

Website: ${SITE_URL}/
Download for Android: ${ANDROID_URL}

## Questions and answers

${FAQ.map((f) => `### ${f.q}\n\n${f.a}`).join('\n\n')}

## Releases

${releases.map((r) => `### ${r.version}${r.published ? ` (${day(r.published)})` : ''}\n\n${clean(r.body)}`).join('\n\n')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
