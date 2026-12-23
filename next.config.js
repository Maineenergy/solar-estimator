/** @type {import('next').NextConfig} */
const nextConfig = {
  // Vercel sets VERCEL_ENV to production, preview or development when it builds
  env: { SITE_ENV: process.env.VERCEL_ENV || 'development' },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'cdn.admin-sr.com' },
      { protocol: 'https', hostname: 'maps.googleapis.com' },
    ],
  },
}

module.exports = nextConfig
