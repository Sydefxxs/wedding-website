import { siteUrl } from './site-url'
import { localHref, tr, type Lang } from './i18n'
import { fillRsvpCopy, partySize, type RsvpInput } from './rsvp'
import type { SiteSettings, WeddingEvent } from './types'
import { googleMapsUrl, icsText } from './utils'

type Reply = RsvpInput & { email: string; lang: Lang }

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)
/** Details the couple hasn't filled in yet stay in [brackets]; those never go out in an email. */
const known = (s?: string) => (s && !/\[[^\]]*\]/.test(s) ? s : '')
/** The form is open to anyone, so nothing a stranger types can put a link in an email that comes from the couple. */
export const plainName = (s: string) => (/https?:|www\.|\/\/|\.[a-z]{2,}(\b|\/)|@/i.test(s) ? '' : s.replace(/[\r\n]+/g, ' ').slice(0, 80))

/** The email a guest gets after replying: a thank-you, what they told us, and every event with its address. */
export function rsvpEmail(r: Reply, s: SiteSettings, events: WeddingEvent[]) {
  const t = tr(r.lang)
  const couple = `${s.partnerOne} & ${s.partnerTwo}`
  const name = plainName(r.name)
  const family = plainName(r.family) || name || t('your family')
  const vars = { family, name: name || family, count: partySize(r), date: s.dateLabel }
  const link = (path: string) => siteUrl() + localHref(r.lang, path)
  const fill = (text: string) => fillRsvpCopy(text, vars, r.lang)

  const heading = fill(r.attending ? s.rsvp.yesHeading : s.rsvp.noHeading)
  const message = fill(r.attending ? s.rsvp.yesMessage : s.rsvp.noMessage)
  const counts = r.attending
    ? ([['Adults', r.adults], ['Children', r.children], ['Plus ones', r.plusOnes]] as const).filter(([, n]) => n > 0).map(([l, n]) => `${t(l)}: ${n}`)
    : []
  const shown = r.attending ? events.filter((e) => known(e.name)) : []
  const change = `${t('Plans changed? Send it again before {date} and we’ll use your latest answer.', { date: s.rsvpDeadlineLabel })}`

  // Email apps don't read stylesheets or CSS variables, so the look is written inline: ink on white with a gold line
  const p = 'margin:0 0 16px;font:17px/1.6 Georgia,serif;color:#2b2527'
  const small = 'font:15px/1.6 Arial,sans-serif;color:#5c5356'
  const a = 'color:#7a5c14'
  const html = `<!doctype html><html lang="${r.lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"></head><body style="margin:0;background:#ffffff">
<div style="max-width:560px;margin:0 auto;padding:40px 24px">
<p style="margin:0 0 32px;font:22px Georgia,serif;color:#2b2527;border-bottom:1px solid #c9a961;padding-bottom:16px">${esc(couple)}</p>
<h1 style="margin:0 0 16px;font:normal 32px/1.2 Georgia,serif;color:#2b2527">${esc(heading)}</h1>
<p style="${p}">${esc(message)}</p>
${counts.length ? `<p style="${p}"><strong>${esc(t('Your reply'))}</strong><br>${counts.map(esc).join('<br>')}</p>` : ''}
${shown.map((e) => `<div style="border-top:1px solid #e6dfd6;padding:20px 0">
<p style="margin:0 0 4px;font:21px Georgia,serif;color:#2b2527">${esc(e.name)}</p>
<p style="margin:0;${small}">${[`${known(e.dayLabel)}${known(e.timeLabel) ? `, ${e.timeLabel}` : ''}`, known(e.venue), known(e.address)].filter(Boolean).map(esc).join('<br>')}${known(e.address) ? `<br><a style="${a}" href="${esc(googleMapsUrl(e))}">${esc(t('Directions'))}</a>` : ''}</p>
</div>`).join('\n')}
<p style="${p};border-top:1px solid #e6dfd6;padding-top:20px">${esc(change)} <a style="${a}" href="${esc(link('/rsvp'))}">${esc(t('Change our answer'))}</a></p>
${r.attending ? `<p style="${p}"><a style="${a}" href="${esc(link('/'))}">${esc(t('Open the wedding website'))}</a></p>` : ''}
<p style="margin:24px 0 0;font:italic 19px Georgia,serif;color:#2b2527">${esc(t('With love,'))} ${esc(couple)}</p>
</div></body></html>`

  const text = [
    heading, message, counts.length ? `${t('Your reply')}: ${counts.join(', ')}` : '',
    ...shown.map((e) => [e.name, [known(e.dayLabel), known(e.timeLabel)].filter(Boolean).join(', '), known(e.venue), known(e.address), known(e.address) && googleMapsUrl(e)].filter(Boolean).join('\n')),
    `${change} ${link('/rsvp')}`, `${t('With love,')} ${couple}`,
  ].filter(Boolean).join('\n\n')

  const dated = shown.filter((e) => known(e.address) && !Number.isNaN(Date.parse(e.start)))
  return {
    subject: r.attending ? t('We got your RSVP! {couple}, {date}', { couple, date: s.dateLabel }) : t('We got your reply. {couple}', { couple }),
    html,
    text,
    calendar: dated.length ? icsText(dated, couple) : '',
  }
}

// At most 3 emails an hour to one address, so nobody can use the form to flood someone's inbox (per server instance)
const sent = new Map<string, number[]>()
function mayEmail(address: string) {
  const key = address.toLowerCase()
  const recent = (sent.get(key) ?? []).filter((at) => Date.now() - at < 3600_000)
  if (recent.length >= 3) return false
  sent.set(key, [...recent, Date.now()])
  return true
}

/** Sends the confirmation through Resend. Does nothing until RESEND_API_KEY and RSVP_FROM_EMAIL are set. */
export async function sendRsvpEmail(r: Reply, s: SiteSettings, events: WeddingEvent[]): Promise<boolean> {
  const key = process.env.RESEND_API_KEY
  const from = process.env.RSVP_FROM_EMAIL
  if (!key || !from || !mayEmail(r.email)) return false
  try {
    const { subject, html, text, calendar } = rsvpEmail(r, s, events)
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: from.includes('<') ? from : `${s.partnerOne} & ${s.partnerTwo} <${from}>`,
        to: [r.email],
        ...(s.contactEmail ? { reply_to: s.contactEmail } : {}),
        subject,
        html,
        text,
        ...(calendar ? { attachments: [{ filename: 'wedding.ics', content: Buffer.from(calendar).toString('base64'), content_type: 'text/calendar' }] } : {}),
      }),
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) console.error('[rsvp] confirmation email refused', res.status)
    return res.ok
  } catch (err) {
    console.error('[rsvp] confirmation email failed', err instanceof Error ? err.name : err)
    return false
  }
}
