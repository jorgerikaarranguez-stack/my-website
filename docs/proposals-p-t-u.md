# P, T, U

**T and U are done** (owner ran the SQL on 2026-12-05; now migration 9). Only P is still waiting.

These three need a database change or an outside service, so they are **not switched on yet**.
The app does not use any of the new columns until you say yes and run the SQL.

## T. Rent due dates

What it adds: each occupant gets a "rent is due on day N" setting (1 to 28). The This month
list can then say "Due in 3 days" or "Overdue since the 5th" for each person.

1. Read `supabase/proposals/T-rent-due-day.sql` (one new optional column, nothing deleted).
2. Supabase → SQL Editor → paste it → Run.
3. Tell Claude "T is done" and the app part will be added (due day field in the occupant form,
   due/overdue labels on Payments).

## U. Deposits and extra charges

What it adds: each payment record gets a type: Rent, Deposit, Advance, Electricity, Water or Other.
Old records automatically become "Rent".

1. Read `supabase/proposals/U-payment-kinds.sql`.
2. Supabase → SQL Editor → paste it → Run.
3. Tell Claude "U is done" and the app part will be added (a "What is this for?" picker
   in the payment form, the type on receipts, the CSV and the income summary).

## P. Email the landlord when an inquiry arrives

No SQL is needed, but it needs an email service and two secret keys.

1. Make a free account at resend.com, add and verify a sending domain
   (or use their test sender while testing), and create an **API key**.
2. Vercel → your project → Settings → Environment Variables, add:
   - `RESEND_API_KEY` = the key from Resend (never paste it into chat)
   - `INQUIRY_WEBHOOK_SECRET` = any long random text you make up
3. Tell Claude "P keys are added". Claude then adds a small server route
   (`/api/inquiry-email`) that sends "New inquiry for {your property}" to the landlord.
4. Last, in Supabase → Database → Webhooks → Create: table `inquiries`, event `Insert`,
   type HTTP request, URL `https://abodee-ashy.vercel.app/api/inquiry-email`,
   header `x-webhook-secret` = the same random text as in step 2.

The same Resend account can also send the **Forgot password** emails (see below), so it is worth
doing once for both.

## Forgot password (already built): settings to check

1. Supabase → Authentication → URL Configuration:
   - Site URL: `https://abodee-ashy.vercel.app`
   - Redirect URLs: add `https://abodee-ashy.vercel.app/auth/confirm`
     (and `https://*-abodee*.vercel.app/auth/confirm` if you test preview sites).
2. Supabase's built-in email sender only allows a few emails per hour. For real use:
   Authentication → Emails → SMTP Settings → turn on custom SMTP and use Resend
   (host `smtp.resend.com`, port `465`, user `resend`, password = your Resend API key).
3. Optional, makes the link work even if opened on another phone or browser:
   Authentication → Emails → Templates → "Reset Password", change the link to
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery&next=/reset-password`
