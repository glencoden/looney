import { absoluteUrl } from '@/lib/seo/metadata'
import type { MetadataRoute } from 'next'

// Named one by one, so that no crawler has to guess whether `*` means it:
// search engines, and the crawlers that read for answer engines and models.
const CRAWLERS = [
    'Googlebot',
    'Bingbot',
    'DuckDuckBot',
    'Applebot',
    'Applebot-Extended',
    'Google-Extended',
    'GPTBot',
    'OAI-SearchBot',
    'ChatGPT-User',
    'ClaudeBot',
    'Claude-SearchBot',
    'Claude-User',
    'PerplexityBot',
    'Perplexity-User',
    'MistralAI-User',
    'DuckAssistBot',
    'Amazonbot',
    'meta-externalagent',
    'CCBot',
]

/** A setlist page is for whoever was given its link. */
const PRIVATE = ['/setlist/', '/api/']

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            { userAgent: '*', allow: '/', disallow: PRIVATE },
            { userAgent: CRAWLERS, allow: '/', disallow: PRIVATE },
        ],
        sitemap: absoluteUrl('/sitemap.xml'),
        host: absoluteUrl('/').replace(/\/$/, ''),
    }
}
