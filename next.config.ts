import type { NextConfig } from 'next'

/**
 * PAGES_BASE_PATH set (e.g. "/wedding-website") → static preview build for GitHub Pages
 * (see scripts/build-pages.sh). Unset → the full site (Vercel): RSVP saving, Studio, image optimization.
 */
const pagesBase = process.env.PAGES_BASE_PATH
const isPages = pagesBase !== undefined

const nextConfig: NextConfig = {
  // Static export can't use partial prerendering, so the Pages preview turns it off (and keeps 'use cache')
  cacheComponents: !isPages,
  partialPrefetching: !isPages,
  ...(isPages ? { output: 'export' as const, basePath: pagesBase, trailingSlash: true } : {}),
  experimental: {
    ...(isPages ? { useCache: true } : {}),
    // Guest photo uploads (already shrunk in the browser) — one photo per request
    serverActions: { bodySizeLimit: '10mb' },
  },
  // The dashboard can't be shown inside another website (static export has no headers)
  ...(isPages
    ? {}
    : {
        headers: async () => [
          {
            source: '/dashboard/:path*',
            headers: [
              { key: 'X-Frame-Options', value: 'DENY' },
              { key: 'Content-Security-Policy', value: "frame-ancestors 'none'" },
              { key: 'Referrer-Policy', value: 'same-origin' },
            ],
          },
          {
            // The address itself is the key, so it must never be passed on to other sites or search engines
            source: '/plan/:path*',
            headers: [
              { key: 'X-Frame-Options', value: 'DENY' },
              { key: 'Referrer-Policy', value: 'no-referrer' },
              { key: 'X-Robots-Tag', value: 'noindex, nofollow' },
            ],
          },
        ],
      }),
  // `npm run dev` prints server action arguments by default; ours contain guests' names and numbers
  logging: { serverFunctions: false },
  env: { NEXT_PUBLIC_BASE_PATH: pagesBase ?? '' },
  // The link-preview image reads our photo + fonts from disk; make sure hosts bundle them with that route
  outputFileTracingIncludes: {
    '/opengraph-image*': ['./public/photos/**/*', './app/fonts/og/**/*'],
  },
  images: {
    unoptimized: isPages, // static hosting has no image optimizer
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [{ protocol: 'https', hostname: 'cdn.sanity.io' }],
  },
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
}

export default nextConfig
