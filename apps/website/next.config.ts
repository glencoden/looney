import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
    reactCompiler: true,
    transpilePackages: ['@looney/ui'],
}

export default nextConfig
