# Deployment Guide (Vercel + Supabase)

Abodee runs on **Vercel** (the Next.js app) and **Supabase** (database, auth, storage). The database is already set up (Phase 3); deployment only connects the app to it.

## 1. Get the code onto `main`

Vercel deploys the **production branch** (normally `main`) as the live site and every other branch as a preview. All Abodee work is on the development branch, so it is merged into `main` through a pull request first.

## 2. Create the Vercel project

1. Sign in at [vercel.com](https://vercel.com) with your GitHub account.
2. **Add New → Project →** import the `my-website` repository.
3. Framework preset: **Next.js** (detected automatically). Leave build settings as default.
4. **Environment Variables** — add both, for all environments (Production, Preview, Development):

   | Name | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | `https://<project-ref>.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | the `sb_publishable_…` key |

   Do **not** add the Supabase secret / service-role key — the app never uses it.
5. **Deploy.** The first build takes 1–3 minutes. Vercel gives you a URL like `https://my-website-xxxx.vercel.app`.

Optional: rename the project to `abodee` (Settings → General) to get `abodee-<something>.vercel.app`, or add a custom domain and set `NEXT_PUBLIC_SITE_URL` to it.

## 3. Point Supabase Auth at the live site

Supabase Dashboard → **Authentication → URL Configuration**:

- **Site URL:** your Vercel production URL (e.g. `https://abodee-xxxx.vercel.app`)
- **Redirect URLs:** add the same URL followed by `/**`

(Email confirmation is off for the academic deployment, so these are used for password-related links only; setting them correctly keeps auth emails pointing at the live site.)

## 4. Before the demo

- Free Supabase projects **pause after a period of inactivity** — open the Supabase dashboard and resume the project before presenting.
- The demo landlord (`demo.landlord@example.com`) owns the three fictional sample listings and their sample occupants, payments, and inquiries.
- The administrator account is the one promoted via SQL in Phase 3.

## 5. How updates deploy

Every push to `main` redeploys production automatically. Pushes to other branches create preview deployments with their own URLs, useful for checking a change before merging.

## 6. Production checklist

- [ ] Environment variables set in Vercel (2)
- [ ] Supabase Site URL and redirect URLs updated
- [ ] Live site loads, listings show, search and filters work
- [ ] Landlord login and admin login work on the live site
- [ ] Inquiry form works on the live site
- [ ] Sharing a listing link shows a preview card
- [ ] Test accounts and test data removed (section 7)

## 7. Removing test data

Automated testing used fictional accounts named `abodee.test.*@example.com`. Remove them once the live site is verified (SQL provided separately during Phase 8, then delete the users under Authentication → Users). The demo landlord and the sample listings stay.
