# Roadmap — Arath & Ruby · April 24, 2027

Each phase ends with something we can open and react to. Agents/skills referenced live in `.claude/` — see [`AI_WORKFLOW.md`](AI_WORKFLOW.md).

---

## Phase 0 — Plan & document ✅
- [x] Research top wedding websites → `docs/INSPIRATION.md`
- [x] Stack: Next.js + Sanity + GSAP → `docs/ARCHITECTURE.md`
- [x] Design direction → `DESIGN.md`
- [x] Image slot plan → `docs/PLACEHOLDER_IMAGES.md`
- [x] Project agents & skills → `.claude/`
- [x] Names (Arath & Ruby Garza) and date (April 24, 2027)

## Phase 1 — Foundation ✅
- [x] Next.js 16 + TypeScript + Tailwind 4 + ESLint
- [x] `DESIGN.md` tokens → CSS variables + Tailwind theme
- [x] Self-hosted fonts (Cormorant Garamond + Jost)
- [x] Layout: menu that turns solid on scroll (RSVP always visible), full-screen phone menu, footer
- [x] Lenis smooth scroll + reduced-motion fallback
- [x] Live preview on GitHub Pages → https://sydefxxs.github.io/wedding-website/ (auto-deploys on push)
- [x] Full site on Vercel (saved RSVPs, editor) — project `wedding-website`
- [x] Custom domain → https://arathandruby.com

## Phase 2 — CMS (make it editable) 🟡
- [x] Embedded Studio at `/studio`, sidebar organized for us
- [x] Schemas: site settings, events, story, hotels, wedding party, FAQ, registry, gallery, custom pages, guests, RSVPs
- [x] "Still placeholder" list in the Studio
- [x] Webhook route for instant updates
- [x] `npm run seed` — loads all content + photos into Sanity
- [x] One-click GitHub Action "Load content into Sanity" (keys stay in GitHub secrets)
- [x] Studio **RSVPs** tab: counts per event, who hasn't replied, CSV download
- [x] Sanity project created (ID `8wf6040b`, dataset `production`), keys stored, content seeded
- [ ] Click-to-edit Visual Editing (Presentation tool)

## Phase 2b — Owner dashboard 🟡
- [x] `/dashboard` with one password: overview, what's still unfinished
- [x] Edit every page, menu, photo and color, with a live color preview
- [x] Guest photos: approve, hide, delete for good, add to our gallery
- [x] Guest list (with spreadsheet import) and RSVPs (add, edit, totals, CSV)
- [ ] Set `DASHBOARD_PASSWORD` in Vercel
- [ ] Text invites
- [x] Private plan for the day, with phone numbers and a link for family and helpers (`/plan/<key>`)
- [x] To-do list and budget

## Phase 3 — Pages ✅
- [x] Home — hero, countdown, intro, the weekend, story collage, gallery strip, travel teaser
- [x] Our Story — timeline
- [x] Schedule — event cards, directions, add-to-calendar (Google / .ics)
- [x] Venue card with directions (travel & hotels removed — most guests are local)
- [x] Wedding Party · Gallery (+ viewer) · Registry · FAQ
- [x] Custom pages (example: `/things-to-do`)
- [x] Link-preview card with our save-the-date photo; favicon from our initials

## Phase 4 — The "wow" ✅
- [x] Hero: names reveal letter by letter, slow photo zoom; vertical photos get a tall side panel on desktop
- [x] Page transition curtain
- [x] Our Story: thread draws down the page, photos in parallax
- [x] Gallery strip pins and glides sideways (swipe row on phones)
- [x] Photo curtain reveals, monogram ring draw, live countdown
- [x] Reduced-motion versions of everything

## Phase 5 — RSVP 🟡
- [x] Open RSVP — anyone with the link can reply (spam honeypot + rate limit); guest list is optional, for tracking
- [x] Family name, adults, children, plus ones (+ names), song request, note, phone/email
- [x] Personal thank-you with the family's name, editable in Site Settings → RSVP page
- [x] Confirmation screen; validation; works in demo mode now
- [x] Guest list CSV import (`npm run import-guests`, preview first)
- [x] Turn on saving to Sanity
- [x] Studio RSVPs tab: head count (adults / kids / plus ones), CSV download
- [x] Confirmation email with the events and a calendar file
- [ ] Turn it on: `RESEND_API_KEY` and `RSVP_FROM_EMAIL` in Vercel (needs the domain)
- [x] Text invites from the dashboard: type a number (or pick a family), send from our own phone, see who's been invited. In English or Spanish, with the site password while it's on

## Phase 5b — Guest photo sharing 🟡
- [x] `/photos`: guests upload from their phones (shrunk in the browser), shared grid, viewer, download one or all (zip)
- [x] Editor controls: hide photos, approve-before-showing, optional upload code for table cards, open/close uploads
- [ ] Saving uploads (needs Sanity + Vercel — `docs/SETUP.md`)
- [x] Table cards with QR codes, ready to print from the dashboard
- [ ] Print the table cards, after the domain is final

## Phase 5c — Guest extras 🟡
- [x] Spanish version of every page
- [x] Envelope that opens on the first visit
- [x] What to wear page
- [x] Quiz page
- [ ] Our quiz questions (dashboard → Website → Quiz)
- [x] Wedding day home page and thank-you version
- [x] News banner
- [x] Important pages work with a weak signal

## Phase 5c — Guest book, clips, album & keepsakes 🟡
- [x] `/guestbook`: written and voice messages, plus a time capsule sealed until the first anniversary
- [x] `/photos`: video clips up to a minute, shrunk to 720p on the guest's phone, location data removed
- [x] `/album`: the photographer's photos, with one download for all of them
- [x] Dashboard → **Messages**: approve, keep private or delete · Dashboard → **Keep everything**: one zip of it all
- [x] Linked from the home page and the thank-you page (the album once it has photos)
- [ ] Try a clip and a voice message from a real iPhone and a real Android phone
- [ ] After the wedding: photographer's OK, then add the album photos

## Phase 6 — Polish, privacy & launch
- [x] City, venue, times, dress code, kids, parking, RSVP deadline, contact email
- [ ] Remaining `[brackets]`: story, wedding party, registry
- [ ] Remaining photos: venue, wedding party (`swap-placeholder-image` skill)
- [ ] Ask Roy Esparza for web-size files (and OK to post with credit)
- [x] Optional site password (dashboard → Site password)
- [ ] Accessibility + Lighthouse pass (`qa-reviewer` agent, `launch-checklist` skill)
- [x] Custom domain → https://arathandruby.com
- [x] Home page can be found on Google; the other pages stay out
- [ ] Google Search Console: prove we own the domain and ask Google to visit
- [ ] Final proofread by both of us → send the link 🎉

---

## Still needed from us
- Photos of our parents (Mayra & Jose Garza, Linda & Felipe Morales)
- Padrinos: names, which padrinos they are, photos
- Our Story: the text and dates for each moment
- Registry: real Amazon link, honeymoon destination + fund link

