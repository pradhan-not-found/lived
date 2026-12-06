import { ANDROID_URL } from '@/components/Brand';
import { FAQ } from '@/components/faq';
import { getReleaseInfo, SITE_URL } from '@/components/seo';

export const dynamic = 'force-static';

/** A plain-text brief for AI assistants (llmstxt.org), built from the same content as the site. */
export async function GET() {
  const latest = (await getReleaseInfo())[0];
  const text = `# Lived

> Lived is a free, minimalist app that shows your day, month, year and life as dots. Every dot is a day you lived: white dots are time already lived, dark dots are time still ahead. Available for Android 7.0 or later; iPhone is coming soon.

Key facts:
- Price: free. No ads, no subscriptions, no in-app purchases.
- Platform: Android 7.0 or later${latest ? `. Latest version: ${latest.version}` : ''}. iPhone: coming soon.
- Privacy: no account, no analytics, no tracking. Data stays on the phone.
- Design: minimal, black and white.

## Pages

- [Home](${SITE_URL}/): what Lived is, with the Android download.
- [Questions](${SITE_URL}/faq/): answers about features, widgets, privacy and installing.
- [Releases](${SITE_URL}/releases/): every version and what changed.
- [Download for Android](${ANDROID_URL}): the latest APK, direct.

## Questions

${FAQ.map((f) => `- [${f.q}](${SITE_URL}/faq/#${f.id}): ${f.a}`).join('\n')}

## Optional

- [Full text](${SITE_URL}/llms-full.txt): every answer and all release notes in one file.
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
