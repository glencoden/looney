import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
    reactCompiler: true,
    transpilePackages: [
        '@looney/ui',
        '@looney/fsd',
        '@looney/api',
        '@looney/domain',
    ],
}

export default nextConfig
