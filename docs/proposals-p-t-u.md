# P, T, U

**T and U are done** (owner ran the SQL on 2026-12-05; now migration 9). Only P is still waiting (code built; needs Vercel keys + SQL).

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

Built: `src/app/api/inquiry-email/route.ts` (needs the secret header) and
`src/server/email/inquiry-email.ts` (plain-text email through the same Gmail as the
password emails). The database part is `supabase/proposals/P-inquiry-email.sql`.

Order matters:
1. Merge (so `/api/inquiry-email` is live).
2. Vercel → project → Settings → Environment Variables (Production), add:
   - `GMAIL_USER` = `abodee.mati@gmail.com`
   - `GMAIL_APP_PASSWORD` = the 16-letter App password, no spaces
   - `INQUIRY_WEBHOOK_SECRET` = a long random text you make (e.g. 40 letters and numbers)
   Then Deployments → latest → Redeploy.
3. Supabase SQL Editor: paste `supabase/proposals/P-inquiry-email.sql`, replace
   `PASTE-THE-SAME-SECRET-AS-IN-VERCEL` with the same secret, Run.
4. Test: send an inquiry on your own published listing; the email goes to the
   landlord account's email. Delivery problems show in Vercel → Logs (search "inquiry-email").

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
