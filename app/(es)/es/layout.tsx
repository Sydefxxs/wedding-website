import '@/app/globals.css'
import { SiteShell, siteMetadata, siteViewport } from '@/components/layout/SiteShell'

export const generateMetadata = () => siteMetadata('es')
export const generateViewport = siteViewport

export default function Layout({ children }: { children: React.ReactNode }) {
  return <SiteShell lang="es">{children}</SiteShell>
}
