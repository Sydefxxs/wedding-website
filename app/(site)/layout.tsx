import '@/app/globals.css'
import { SiteShell, siteMetadata, siteViewport } from '@/components/layout/SiteShell'

export const generateMetadata = () => siteMetadata('en')
export const generateViewport = siteViewport

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteShell lang="en">{children}</SiteShell>
}
