# Architecture

## Folder structure (target)

```
wedding-website/
├── app/
│   ├── (site)/                 # Public site
│   │   ├── layout.tsx          # Nav, footer, Lenis, page transitions
│   │   ├── page.tsx            # Home
│   │   ├── [slug]/page.tsx     # Any CMS page (story, schedule, travel, faq…)
│   │   └── rsvp/page.tsx       # RSVP flow
│   ├── studio/[[...tool]]/     # Embedded Sanity Studio (editor)
│   └── api/revalidate/route.ts # Sanity webhook → instant updates
├── components/
│   ├── sections/               # Hero, Story, Schedule, Travel, Gallery, FAQ… (one per CMS section type)
│   ├── motion/                 # Reveal, Parallax, PinnedTimeline, PageTransition
│   └── ui/                     # Button, Input, Card, Accordion, Countdown
├── sanity/
│   ├── schemaTypes/            # Content models (see below)
│   ├── lib/                    # client, queries (GROQ), image builder
│   └── structure.ts            # Studio sidebar layout
├── lib/                        # ics calendar, utils
├── public/placeholders/        # Temp images (see PLACEHOLDER_IMAGES.md)
├── styles/tokens.css           # DESIGN.md → CSS variables
├── DESIGN.md
└── .claude/                    # Agents & skills
```

## Content model (Sanity)

| Type | Fields (main) |
|---|---|
| `siteSettings` (singleton) | names, date, location, monogram, nav links, RSVP deadline, OG image, password on/off |
| `page` | title, slug, SEO, `sections[]` (page builder) |
| Section blocks | `hero`, `intro`, `storyTimeline`, `eventList`, `travelInfo`, `hotelList`, `peopleGrid`, `gallery`, `registryLinks`, `faqList`, `ctaBanner`, `richText` |
| `event` | name, start/end, venue, address, map URL, attire, description, invite-only flag |
| `storyMoment` | date, title, text, image |
| `person` | name, role, side, photo, note |
| `faq` | question, answer, order |
| `galleryImage` | image, caption, orientation |
| `registry` | name, URL, logo |
| `guest` (private ID: `guest.…`) | full name, household, invited events[], plus-one allowed |
| `guestPhoto` (private ID: `guestPhoto.…`) | image, shared by, caption, hidden, uploadedAt — uploaded from `/photos` |
| `invite` (private ID: `invite.…`) | name, phone, openedAt, sentAt, guest ref (weak) — who was texted from `/dashboard/invites` |
| `rsvp` (private ID: `rsvp.…`) | name, family, attending, adults, children, plus ones (+ names), phone, email, song, message, guest ref, submittedAt |
| `privateSettings` (one document: `settings.private`) | photo upload code |

Because pages are a **section builder**, we can add, remove and reorder sections on any page from Studio without code.

## RSVP flow
1. Anyone with the link enters their name, family, head count and plus ones.
2. Submit → server action validates (zod, honeypot, rate limit) and writes an `rsvp` doc with a server-only Sanity write token.
3. If the name matches the optional guest list, the reply is linked to that entry (only used for "who hasn't replied").
4. Thank-you screen with their family name.
5. We view/export RSVPs in Studio (custom list view + CSV export).

## Languages
Every page exists in English (`app/(site)`) and Spanish (`app/(es)/es`); both render the same `components/pages/*Page.tsx` with a `lang` prop. Fixed words go through `t('English words')` with the Spanish in `lib/i18n/es.ts` (`npm test` fails if one is missing). Fields the couple edits get a Spanish twin by adding them to `lib/i18n/fields.ts`; an empty twin falls back to English.

## Before, on and after the day
`lib/phase.ts` picks the home page from the wedding date (or the dashboard setting): invitation, `/today`, then `/thank-you`.

## Weak signal
`public/sw.js` saves the home, today, schedule and FAQ pages in both languages. It always tries the network first and shows the saved copy after 4 seconds. It never saves the dashboard, studio, password page or anything a guest sends.

## Performance & privacy budget
- Lighthouse mobile ≥ 90; LCP < 2.5s; CLS < 0.1
- Hero image priority-loaded, AVIF/WebP via Sanity CDN, blur placeholders (LQIP)
- Animations GPU-only (transform/opacity); GSAP loaded only on pages that use it
- Optional site password: set in the dashboard, kept in the private record `settings.sitePassword`, checked by `proxy.ts` before every page, form and resized photo. The database itself is public, so this keeps out people with the link, not a determined developer. If Sanity can't be reached and the server has no earlier answer, guests are let in; `noindex` until we decide
- Secrets only in Vercel env vars, never committed

## Environment variables
```
NEXT_PUBLIC_SANITY_PROJECT_ID=
NEXT_PUBLIC_SANITY_DATASET=production
SANITY_API_READ_TOKEN=
SANITY_API_WRITE_TOKEN=      # server-only, RSVP writes
SANITY_REVALIDATE_SECRET=
DASHBOARD_PASSWORD=          # opens /dashboard
RESEND_API_KEY=              # optional: RSVP confirmation emails
RSVP_FROM_EMAIL=             # optional: e.g. rsvp@our-domain.com, on a domain verified in Resend
```
