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

A guest list is only for tracking: fill in `docs/guest-list-template.csv` (one row per family, names separated by `;`) and send it to Claude, or add families by hand under **Private → Guest list**. The **RSVPs** tab then shows who hasn't replied yet.

## 7. Your own domain (optional)
Buying it inside Vercel is simplest: there are no DNS records to set, and the security certificate and renewals are handled for you.

1. **vercel.com/domains** → search the name → check the first-year **and renewal** price → buy it. Use the same email as your Vercel login, so it's confirmed automatically (otherwise click the link in the confirmation email, or the domain can be suspended).
2. **Vercel → the project → Settings → Domains → Add Existing** → type the domain. If Vercel suggests `www` too, add both. Then **Edit** the `www` one → **Redirect to** → the version without `www`.
3. **sanity.io/manage → the project → API → CORS origins → Add** `https://your-domain`, and again for `https://www.your-domain` only if that's your main address. Tick **Allow credentials**. Without this the editor at `/studio` won't load on the new address.
4. **sanity.io/manage → API → Webhooks**: if there is one, change its URL to `https://your-domain/api/revalidate`.
5. **Vercel → the project → Environment Variables**: if `NEXT_PUBLIC_SITE_URL` is listed, change it to `https://your-domain`. If it isn't, leave it out; the site picks up the domain by itself, as long as **Enable access to System Environment Variables** is ticked.
6. **Vercel → Deployments → the latest one → ⋯ → Redeploy**, so the picture shown when the link is texted uses the new address.
7. Check: open the new address, open `/studio` and sign in, then text yourself the link and look at the preview.

Leave the old `vercel.app` address on, so links already sent keep working. Print QR codes only after the domain works.

---

### Where things are once it's on
| What | Where |
|---|---|
| Edit any text or photo | `/studio` → the matching section |
| See RSVPs + download a spreadsheet | `/studio` → **RSVPs** tab at the top |
| Guest photos (hide any) | `/studio` → **Guest photos** |
| Approval / upload code / close uploads | `/studio` → Site Settings → **Guest photos** |

### Privacy defaults
- Search engines are told not to list the site.
- The guest list never reaches the browser; lookups, RSVPs and uploads run on the server.
- Photos lose their location data before they're stored.

### For developers
`npm run dev` (needs `.env.local` with the same variables) · `npm run seed` · `npm run import-guests -- file.csv [--commit]`.
