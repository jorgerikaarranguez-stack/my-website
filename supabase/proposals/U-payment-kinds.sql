-- PROPOSAL U: record deposits and extra charges, not only rent. NOT applied yet.
-- The owner runs this by hand in the Supabase SQL Editor, only after saying yes.
-- Safe: adds one column with a default, so every existing record becomes 'rent'
-- (which is what they are today). Nothing is deleted.
-- Existing row-level security on payment_records already covers the new column.

alter table public.payment_records
  add column if not exists kind text not null default 'rent'
  check (kind in ('rent', 'deposit', 'advance', 'electricity', 'water', 'other'));

comment on column public.payment_records.kind is
  'What the money is for: rent (default), deposit, advance, electricity, water or other.';
