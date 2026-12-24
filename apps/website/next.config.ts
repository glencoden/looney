import type { NextConfig } from 'next'

const convexUrl = process.env.NEXT_PUBLIC_CONVEX_URL

const nextConfig: NextConfig = {
    reactCompiler: true,
    transpilePackages: [
        '@looney/ui',
        '@looney/fsd',
        '@looney/api',
        '@looney/domain',
    ],
    // Its own reads of font and color data need its folder on disk.
    serverExternalPackages: ['pdfkit'],
    outputFileTracingIncludes: {
        '/setlist/\\[publicId\\]/pdf': [
            './assets/fonts/*.ttf',
            '../../packages/ui/src/assets/logo-black.png',
        ],
        '/og/\\[locale\\]': [
            './assets/fonts/*.ttf',
            '../../packages/ui/src/assets/logo.png',
        ],
    },
    images: {
        // Reference logos lie in Convex storage and reach a visitor through
        // this site. An SVG among them is passed on as it is, with a policy
        // that lets it run nothing.
        remotePatterns: convexUrl
            ? [new URL('/api/storage/**', convexUrl)]
            : [],
        dangerouslyAllowSVG: true,
        contentDispositionType: 'attachment',
        contentSecurityPolicy:
            "default-src 'self'; script-src 'none'; sandbox;",
        formats: ['image/avif', 'image/webp'],
    },
}

export default nextConfig
