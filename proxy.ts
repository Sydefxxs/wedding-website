import { NextResponse, type NextRequest } from 'next/server'
import { SITE_COOKIE, getSitePassword, passValue, sameText } from '@/lib/site-password'

// These have their own lock (dashboard, studio, webhook), or are the password page itself.
// Exact first segments, so a page called /api-story can't slip through.
const OPEN = new Set(['dashboard', 'studio', 'enter', 'sw.js'])

/** Asks for the couple's site password, when they've turned one on, before any page, photo or form is answered. */
export async function proxy(req: NextRequest) {
  const { pathname, search } = req.nextUrl
  if (OPEN.has(pathname.split('/')[1]) || pathname === '/api/revalidate') return NextResponse.next()

  const { on, password } = await getSitePassword()
  if (!on || sameText(req.cookies.get(SITE_COOKIE)?.value ?? '', passValue(password))) return NextResponse.next()

  const wantsPage = req.method === 'GET' && !/^\/_next\//.test(pathname) && !/\.\w{2,5}$/.test(pathname)
  if (!wantsPage) return new NextResponse(null, { status: 401, headers: { 'Cache-Control': 'private, no-store' } })
  const url = req.nextUrl.clone()
  url.pathname = '/enter'
  url.search = ''
  const params = new URLSearchParams(search)
  params.delete('_rsc')
  const query = params.toString()
  url.searchParams.set('next', pathname + (query ? `?${query}` : ''))
  const res = NextResponse.redirect(url, 307)
  res.headers.set('Cache-Control', 'private, no-store')
  return res
}

// Everything except the site's own scripts, styles and fonts, which hold no wedding details beyond the design
export const config = { matcher: ['/((?!_next/static/).*)'] }
