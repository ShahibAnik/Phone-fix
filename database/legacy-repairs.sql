-- Old Records (before Aug 2026): the old Penrose shop's repair log, read-only.
-- Adds one private table and one lookup function. Existing tables, rows, policies and
-- memberships are not changed. The rows themselves are loaded separately (they hold
-- customer names and phone numbers, so they are never stored in this repository).
-- Safe to run again: nothing is dropped and no rows are touched.
begin;

create table if not exists phonefix_private.legacy_repairs (
  row_no      integer primary key,          -- position in the original file, keeps its order for ties
  phone       text check (phone ~ '^[0-9]{10}$'),  -- 10 digits, or null when unknown
  name        text not null default '',
  repair_date date not null,
  device      text not null default '',
  service     text not null default '',     -- exactly as stored, line breaks included
  paid        text not null default ''      -- exactly as stored, e.g. '230', '89.99' or ''
);
create index if not exists legacy_repairs_phone_date
  on phonefix_private.legacy_repairs (phone, repair_date desc, row_no);

-- No one reads or changes the table directly: not the website, not signed-in staff.
alter table phonefix_private.legacy_repairs enable row level security;
revoke all on phonefix_private.legacy_repairs from public, anon, authenticated;

-- Staff who may view customer history look up ONE phone number at a time.
-- Returns the repair date, customer name, phone model, what was fixed and the amount paid, newest first.
-- Rows dated on or after 2026-08-01 are left out: those jobs belong to the current data.
create or replace function public.pf_legacy_lookup(p_phone text)
returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  cutoff constant date := date '2026-08-01';
  digits text := regexp_replace(coalesce(p_phone,''), '[^0-9]', '', 'g');
  found jsonb;
begin
  if not phonefix_private.can('customer_history_view') then
    raise exception 'Your account cannot view customer history' using errcode='42501';
  end if;
  if length(digits)=11 and left(digits,1)='1' then digits := substr(digits,2); end if;
  if digits !~ '^[0-9]{10}$' then
    raise exception 'Enter a 10-digit phone number' using errcode='22023';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'date', to_char(r.repair_date,'YYYY-MM-DD'), 'name', r.name, 'device', r.device,
           'service', r.service, 'paid', r.paid)
         order by r.repair_date desc, r.row_no), '[]'::jsonb)
    into found
    from phonefix_private.legacy_repairs r
   where r.phone=digits and r.repair_date<cutoff;
  return jsonb_build_object('ok', true, 'count', jsonb_array_length(found), 'rows', found);
end
$$;

revoke all on function public.pf_legacy_lookup(text) from public, anon;
grant execute on function public.pf_legacy_lookup(text) to authenticated;

commit;

-- Tell the API to pick up the new function now.
notify pgrst, 'reload schema';
