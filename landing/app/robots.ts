import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/components/seo';

export const dynamic = 'force-static';

/** Open to search engines and to AI assistants, so Lived can be found and cited. */
export default function robots(): MetadataRoute.Robots {
  const ai = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-User', 'Claude-SearchBot', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot'];
  return {
    rules: [{ userAgent: '*', allow: '/' }, ...ai.map((userAgent) => ({ userAgent, allow: '/' }))],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
