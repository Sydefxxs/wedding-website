/** The site's public address. Vercel switches VERCEL_PROJECT_PRODUCTION_URL to the custom domain once there is one. */
export const siteUrl = () =>
  (process.env.NEXT_PUBLIC_SITE_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : 'http://localhost:3000')).replace(/\/$/, '')
