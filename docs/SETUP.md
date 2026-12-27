# Turning on the back end (saved RSVPs, photo uploads, editor)

Everything is built — these steps just create the free accounts and connect them. They need your logins, so you click them; about 15 minutes. Do them in order.

## 1. Sanity — where content, RSVPs and guest photos are stored
1. Go to **sanity.io/manage** → sign up / log in (use Google or GitHub).
2. **Create new project** → name it `Arath & Ruby Wedding` → dataset **production** → *Public* is fine.
3. Copy the **Project ID** (a short code like `ab12cd34`) — send it to Claude, it's not secret.
4. In the project: **API → Tokens → Add API token** → name `website` → permission **Editor** → copy the token (it's only shown once). **Keep this one private — don't paste it in chat.**

## 2. GitHub — store the keys and load the content
1. Go to **github.com/Sydefxxs/wedding-website → Settings → Secrets and variables → Actions**.
2. **Secrets** tab → *New repository secret* → name `SANITY_API_WRITE_TOKEN`, value = the token.
3. **Variables** tab → *New repository variable* → name `SANITY_PROJECT_ID`, value = the Project ID.
4. **Actions** tab → **Load content into Sanity** → *Run workflow*. When it turns green, every page, photo, event and FAQ is in Sanity.

## 3. Vercel — the real website (the GitHub Pages one stays as a preview)
1. Go to **vercel.com** → *Sign up with GitHub*.
2. **Add New → Project** → import `Sydefxxs/wedding-website`.
3. Before clicking Deploy, open **Environment Variables** and add:

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SANITY_PROJECT_ID` | the Project ID |
   | `NEXT_PUBLIC_SANITY_DATASET` | `production` |
   | `SANITY_API_WRITE_TOKEN` | the token |
   | `SANITY_REVALIDATE_SECRET` | any long made-up password, e.g. `rosesandgold-2027-xyz` |

4. **Deploy**. You get a link like `wedding-website-xxxx.vercel.app`.

### Your dashboard password
Add one more variable in Vercel (**Settings → Environment Variables**), then redeploy (**Deployments → ⋯ → Redeploy**):

| Name | Value |
|---|---|
| `DASHBOARD_PASSWORD` | the password you two will use, at least 12 characters. Don't reuse one from another site, and don't paste it in chat. |

Then open **your-link/dashboard**. Changing this password later signs everybody out.

## 4. Let the editor run on that link
In **sanity.io/manage → your project → API → CORS origins → Add**: your Vercel link (e.g. `https://wedding-website-xxxx.vercel.app`), tick **Allow credentials**. Later add your domain the same way (step 7).

Now open **your-link/studio**, log in with the same Sanity account — that's the editor.

## 5. Instant updates (optional but nice)
**sanity.io/manage → API → Webhooks → Create webhook**:
- URL: `https://your-link/api/revalidate`
- Dataset: production · Trigger on: Create, Update, Delete
- HTTP method: POST · Secret: the same `SANITY_REVALIDATE_SECRET`

Without this, edits still show up — just within about an hour instead of seconds.

## 6. Guest list (optional)
Anyone with the link can RSVP — they type their name, their family name, how many adults and kids are coming and any plus ones, and get a personal thank-you ("The Lopez Family, we can't wait to see you there!"). Change that wording in the Studio under **Site Settings → RSVP page**.

A guest list is only for tracking: fill in `docs/guest-list-template.csv` (one row per family, names separated by `;`) and send it to Claude, or add families by hand in the Studio's **RSVPs** tab. The **RSVPs** tab then shows who hasn't replied yet.

## 7. Your own domain — done: arathandruby.com
How it's connected, in case it ever needs fixing:

- **Namecheap** (where it was bought, and where it renews) → Domain List → **Manage** → **Advanced DNS**: an `A` record for `@` and a `CNAME` for `www`, both with the values Vercel shows.
- **Vercel → the project → Settings → Domains**: `arathandruby.com` is the main address, `www.arathandruby.com` redirects to it, and the old `vercel.app` address stays on so earlier links keep working.
- **sanity.io/manage → API → CORS origins**: `https://arathandruby.com` with **Allow credentials**. Without it the editor at `/studio` won't load.
- **Sanity webhook**: still uses the `vercel.app` address, which works. If that address is ever redirected or removed, change the webhook to `https://arathandruby.com/api/revalidate`.
- Link previews read the domain from Vercel when the site is built, so after changing domains, redeploy once.

## 8. RSVP confirmation emails (optional)
1. Sign up at **resend.com** (the free plan covers 100 emails a day).
2. **Domains → Add domain** → `arathandruby.com`, and add the records it shows in Namecheap → Advanced DNS.
3. **API Keys → Create** → copy the key. Keep it private.
4. In Vercel → Settings → Environment Variables, add `RESEND_API_KEY` (the key) and `RSVP_FROM_EMAIL` (e.g. `rsvp@arathandruby.com`), then redeploy.

Guests who leave an email then get a thank-you with every event, the addresses and a calendar file, in the language they used. Replies go to the contact email in Site Settings.

---

### Where things are once it's on
| What | Where |
|---|---|
| Edit any text or photo | `/studio` → the matching section |
| See RSVPs + download a spreadsheet | `/studio` → **RSVPs** tab at the top |
| Guest photos (hide any) | `/studio` → **Guest photos** |
| Approval / close uploads | `/studio` → Site Settings → **Guest photos** |
| Upload code | `/studio` → Private → **Photo upload code** |

### Privacy defaults
- Search engines may list only the home page, in English and Spanish. Every other page tells them to stay out (`homeMetadata` and `siteMetadata` in `components/layout/SiteShell.tsx`). While the site password is on, they can't read the home page either.
- The guest list never reaches the browser; lookups, RSVPs and uploads run on the server.
- RSVPs and guest list entries are saved under private IDs, so only people signed in to the editor can read them. Check any time: GitHub → Actions → **Check RSVP privacy**.
- Photos lose their location data before they're stored.

### For developers
`npm run dev` (needs `.env.local` with the same variables) · `npm run seed` · `npm run import-guests -- file.csv [--commit]`.
