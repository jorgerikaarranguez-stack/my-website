-- Migration 9 (owner ran this by hand on 2026-12-05, from supabase/proposals/T and U).
-- T: optional rent due day per occupant. U: what each payment record is for.
-- Only adds columns; existing rows keep their data (old payments become 'rent').

alter table public.occupants
  add column if not exists rent_due_day smallint
  check (rent_due_day between 1 and 28);

comment on column public.occupants.rent_due_day is
  'Day of the month rent is due (1-28). NULL = not set; the app then uses the move-in day.';

alter table public.payment_records
  add column if not exists kind text not null default 'rent'
  check (kind in ('rent', 'deposit', 'advance', 'electricity', 'water', 'other'));

comment on column public.payment_records.kind is
  'What the money is for: rent (default), deposit, advance, electricity, water or other.';
