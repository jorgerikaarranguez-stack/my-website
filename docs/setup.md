# Setup Guide

## 1. Create the Supabase project

1. Sign in at [supabase.com](https://supabase.com) and click **New project**.
2. Name: `abodee` · Region: **Southeast Asia (Singapore)** (closest to the Philippines) · Generate a strong database password and store it in a password manager.
3. Wait for the project to finish provisioning.

## 2. Configure authentication

Supabase Dashboard → **Authentication → Sign In / Providers → Email**:

- **Enable email provider:** on
- **Confirm email:** **off** (project decision #2 — academic deployment; turn it on for a real production launch)

## 3. Get the keys

Supabase Dashboard → **Project Settings → API Keys** (and **Data API** for the URL):

| Value | Where it goes | Secret? |
|---|---|---|
| Project URL (`https://<ref>.supabase.co`) | `NEXT_PUBLIC_SUPABASE_URL` | No |
| Publishable key (`sb_publishable_…`) | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | No — designed to be public; RLS protects the data |
| Secret key / `service_role` key | **Nowhere in this app** | **Yes — never share or commit** |

## 4. Local environment

```bash
cp .env.example .env.local
```

Fill in the two values. `.env.local` is git-ignored.

## 5. Verify

```bash
npm run check
npm run dev
```

Open http://localhost:3000. Visiting `/dashboard` while logged out should redirect to `/login`.

## Free-tier notes

- Free Supabase projects **pause after a period of inactivity**. Before a demo or defense, open the dashboard and resume the project if needed.
- Storage limit is 1 GB, which is why photo uploads are limited to 5 MB each and 10 per property.
