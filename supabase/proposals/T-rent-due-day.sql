-- PROPOSAL T: rent due day for each occupant. NOT applied yet.
-- The owner runs this by hand in the Supabase SQL Editor, only after saying yes.
-- Safe: adds one optional column; no existing data is changed or deleted.
-- Existing row-level security on occupants already covers the new column.

alter table public.occupants
  add column if not exists rent_due_day smallint
  check (rent_due_day between 1 and 28);  -- 28 so it exists in every month

comment on column public.occupants.rent_due_day is
  'Day of the month rent is due (1-28). NULL = not set; the app then uses the move-in day.';
