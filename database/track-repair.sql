-- Track your repair (D034): a public lookup for the /track page.
-- The customer gives a ticket number plus the phone number or email on that ticket.
-- Returns only: ticket, device, stage, ready-by, picked-up time, and the price: total, balance due,
-- amount paid, and (D039) fixing price, priority fee, subtotal and tax when they add up to the total.
-- Never returns the passcode, notes, technician, name or contact details.
-- Read-only on repairs. Safe to run more than once.
begin;

create table if not exists phonefix_private.track_attempts (
  id bigint generated always as identity primary key,
  ticket text not null,
  ok boolean not null,
  at timestamptz not null default now()
);
alter table phonefix_private.track_attempts enable row level security;
revoke all on phonefix_private.track_attempts from public, anon, authenticated;
create index if not exists track_attempts_ticket_at on phonefix_private.track_attempts(ticket, at);
create index if not exists track_attempts_at on phonefix_private.track_attempts(at);

create or replace function phonefix_private.track_num(v text)
returns numeric language sql immutable set search_path='' as $$
  select case when btrim(coalesce(v,'')) ~ '^-?[0-9]+(\.[0-9]+)?$' then btrim(v)::numeric else 0 end
$$;

create or replace function public.pf_track_repair(p_ticket text, p_contact text)
returns jsonb
language plpgsql volatile security definer set search_path='' as $$
declare
  t text := upper(btrim(coalesce(p_ticket,'')));
  c text := lower(btrim(coalesce(p_contact,'')));
  digits text := right(regexp_replace(coalesce(p_contact,''), '\D', '', 'g'), 10);
  d jsonb; was_deleted boolean; pending boolean := false;
  rec_phone text; rec_email text; matched boolean;
  stage text; qs text; total numeric; paid numeric; balance numeric;
  subtotal numeric; tax numeric; fixing numeric; fee numeric; has_split boolean; has_fee boolean;
  not_found constant text := 'We couldn''t find a repair with that ticket number and phone or email. Please check both and try again.';
begin
  if length(t) < 4 or length(t) > 40 or length(c) > 254 or (position('@' in c) = 0 and length(digits) < 10) then
    return jsonb_build_object('ok', false, 'error', not_found);
  end if;

  -- Old attempts are only needed for the hourly limit.
  delete from phonefix_private.track_attempts where at < now() - interval '1 day';
  if (select count(*) from phonefix_private.track_attempts where at > now() - interval '1 minute') >= 300 then
    return jsonb_build_object('ok', false, 'error', 'Tracking is busy right now. Please try again in a minute.');
  end if;
  if (select count(*) from phonefix_private.track_attempts where ticket = t and not ok and at > now() - interval '1 hour') >= 8 then
    return jsonb_build_object('ok', false, 'error', 'Too many tries for this ticket. Please wait an hour or call us at (267) 344-9102.');
  end if;

  select r.data, r.deleted into d, was_deleted
    from public.pf_records r
   where r.store_id = 'philadelphia' and r.kind = 'repairs' and upper(r.record_id) = t
   limit 1;
  if d is null and was_deleted is null then
    select p.record into d from phonefix_private.public_checkins p
     where upper(p.record->>'id') = t order by p.created_at desc limit 1;
    pending := d is not null;
  elsif was_deleted then
    d := null;
  end if;

  if d is not null then
    rec_phone := right(regexp_replace(coalesce(d->>'phone',''), '\D', '', 'g'), 10);
    rec_email := lower(btrim(coalesce(d->>'email','')));
    matched := (length(digits) = 10 and rec_phone = digits)
            or (position('@' in c) > 0 and rec_email <> '' and rec_email = c);
  else
    matched := false;
  end if;

  insert into phonefix_private.track_attempts(ticket, ok) values (t, matched);
  if not matched then
    return jsonb_build_object('ok', false, 'error', not_found);
  end if;

  qs := lower(coalesce(d->>'queueStatus',''));
  stage := case
    when lower(coalesce(d->>'isDelivered','')) in ('true','1') then 'picked_up'
    when pending or lower(coalesce(d->>'selfIntake','')) in ('true','1') then 'checked_in'
    when qs = 'ready' then 'ready'
    when qs in ('progress','inprogress','fixing') then 'fixing'
    else 'queued' end;

  total := phonefix_private.track_num(coalesce(nullif(d->>'totalAmount',''), d->>'price'));
  if lower(coalesce(d->>'isPaid','')) in ('true','1') then
    paid := total;
  else
    select least(total, coalesce(sum(phonefix_private.track_num(x->>'amount')) filter (where phonefix_private.track_num(x->>'amount') > 0), 0))
      into paid
      from jsonb_array_elements(case when jsonb_typeof(d->'payments') = 'array' then d->'payments' else '[]'::jsonb end) x;
  end if;
  balance := greatest(0, total - coalesce(paid, 0));

  -- Price lines are sent only when they add up, so a customer never sees a breakdown that does not match the total.
  subtotal := phonefix_private.track_num(d->>'subtotal');
  tax := phonefix_private.track_num(d->>'taxAmount');
  fixing := phonefix_private.track_num(d->>'fixingPrice');
  fee := phonefix_private.track_num(d->>'priorityFee');
  has_split := total > 0 and subtotal > 0 and tax >= 0 and abs(subtotal + tax - total) < 0.011;
  has_fee := has_split and fee > 0 and coalesce(d->>'fixingPrice','') <> '' and abs(fixing + fee - subtotal) < 0.011;

  return jsonb_build_object(
    'ok', true,
    'ticket', coalesce(d->>'id', t),
    'device', coalesce(d->>'device',''),
    'stage', stage,
    'readyByLabel', case when stage in ('queued','fixing') then coalesce(d->>'readyByLabel','') else '' end,
    'readyBy', case when stage in ('queued','fixing') then phonefix_private.track_num(d->>'readyBy') else 0 end,
    'deliveredAt', case when stage = 'picked_up' then coalesce(d->>'deliveredAt','') else '' end,
    'total', round(total, 2),
    'balance', round(balance, 2),
    'paid', round(coalesce(paid, 0), 2),
    'subtotal', case when has_split then round(subtotal, 2) end,
    'tax', case when has_split then round(tax, 2) end,
    'fixingPrice', case when has_fee then round(fixing, 2) end,
    'priorityFee', case when has_fee then round(fee, 2) end);
end
$$;

revoke all on function phonefix_private.track_num(text) from public, anon, authenticated;
revoke all on function public.pf_track_repair(text, text) from public;
grant execute on function public.pf_track_repair(text, text) to anon, authenticated;

commit;
notify pgrst, 'reload schema';
