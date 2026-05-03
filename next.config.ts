import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  webpack: (config) => {
    config.resolve.alias['pdfjs-dist'] = 'pdfjs-dist/legacy/build/pdf'
    config.resolve.alias['canvas'] = false
    return config
  },
}

export default nextConfig
