import type { NextConfig } from 'next'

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
    },
}

export default nextConfig
