-- PROPOSAL P: email the landlord when a new inquiry arrives. NOT applied yet.
-- The owner runs this by hand in the Supabase SQL Editor, AFTER adding the
-- three Vercel environment variables (docs/proposals-p-t-u.md).
--
-- How it works: after each new inquiry, the database posts the details to
-- https://abodee-ashy.vercel.app/api/inquiry-email with a secret header, in the
-- background (pg_net). The inquiry is always saved, even if the email fails.
-- Nothing existing is changed or deleted.

-- 1. Let the database make web requests (Supabase's pg_net extension).
create extension if not exists pg_net with schema extensions;

-- 2. Keep the shared secret in Supabase Vault (encrypted), not in the code.
--    Replace PASTE-THE-SAME-SECRET-AS-IN-VERCEL before running.
select vault.create_secret('PASTE-THE-SAME-SECRET-AS-IN-VERCEL', 'inquiry_webhook_secret');

-- 3. The trigger function. Runs with the owner's rights so it can read the
--    landlord's email; visitors never see it.
create or replace function public.notify_landlord_of_inquiry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_secret text;
  v_payload jsonb;
begin
  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where name = 'inquiry_webhook_secret'
  limit 1;
  if v_secret is null then
    return new;
  end if;

  select jsonb_build_object(
           'to',           pr.email,
           'landlordName', pr.full_name,
           'propertyName', p.name,
           'roomName',     r.name,
           'fromName',     new.full_name,
           'fromEmail',    new.email,
           'fromPhone',    new.phone,
           'message',      new.message
         )
    into v_payload
  from public.properties p
  join public.profiles pr on pr.id = p.landlord_id
  left join public.rooms r on r.id = new.room_id
  where p.id = new.property_id;

  if v_payload is null or v_payload->>'to' is null then
    return new;
  end if;

  perform net.http_post(
    url     := 'https://abodee-ashy.vercel.app/api/inquiry-email',
    body    := v_payload,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-webhook-secret', v_secret),
    timeout_milliseconds := 10000
  );
  return new;
exception when others then
  -- Never block the visitor's inquiry because of an email problem.
  raise warning 'notify_landlord_of_inquiry: %', sqlerrm;
  return new;
end;
$$;

revoke all on function public.notify_landlord_of_inquiry() from public, anon, authenticated;

-- 4. Run it after every new inquiry.
drop trigger if exists inquiries_notify_landlord on public.inquiries;
create trigger inquiries_notify_landlord
  after insert on public.inquiries
  for each row execute function public.notify_landlord_of_inquiry();
