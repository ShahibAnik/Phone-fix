-- Old Records in the Phone models card (D027, D028): two read-only functions over
-- phonefix_private.legacy_repairs (see legacy-repairs.sql). Owner, manager and developer only.
-- Adds functions and grants only. No table, row, policy or membership is changed.
-- Safe to run again.
begin;

-- Same model key as the website (site/assets/model-stats.js): lower case, letters and digits only.
create or replace function phonefix_private.legacy_model_key(device text)
returns text language sql immutable set search_path='' as $$
  select regexp_replace(lower(coalesce(device,'')), '[^a-z0-9]+', '', 'g')
$$;

-- Amount paid as typed ('230', '$89.99', '1,200') -> number; anything else -> null.
create or replace function phonefix_private.legacy_paid_amount(paid text)
returns numeric language sql immutable set search_path='' as $$
  select case when regexp_replace(coalesce(paid,''), '[\s$,]', '', 'g') ~ '^[0-9]+(\.[0-9]+)?$'
              then round(regexp_replace(paid, '[\s$,]', '', 'g')::numeric, 2) end
$$;

create or replace function phonefix_private.can_view_model_stats()
returns boolean language sql stable security definer set search_path='' as $$
  select exists(
    select 1 from public.pf_members m
     where m.user_id = auth.uid() and m.store_id = 'philadelphia' and m.revoked_at is null
       and coalesce(m.team_role, m.role) in ('developer', 'owner', 'manager'))
$$;

-- Per model: count, most used spelling, and each amount paid with how often and when last.
-- p_from / p_to limit to repairs on or after / on or before those dates (null = no limit).
-- Rows on or after 2026-08-01 are always left out.
drop function if exists public.pf_legacy_model_stats(date);
create or replace function public.pf_legacy_model_stats(p_from date default null, p_to date default null)
returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  cutoff constant date := date '2026-08-01';
  found jsonb;
begin
  if not phonefix_private.can_view_model_stats() then
    raise exception 'Your account cannot view model statistics' using errcode='42501';
  end if;
  with base as (
    select phonefix_private.legacy_model_key(r.device) k,
           btrim(regexp_replace(r.device, '\s+', ' ', 'g')) nm,
           r.repair_date d,
           phonefix_private.legacy_paid_amount(r.paid) price
      from phonefix_private.legacy_repairs r
     where r.repair_date < cutoff and (p_from is null or r.repair_date >= p_from) and (p_to is null or r.repair_date <= p_to)
  ), keyed as (select * from base where k <> ''),
  names as (select k, nm, count(*) c, max(d) last from keyed group by k, nm),
  -- Most used spelling; on a tie prefer mixed case ('iPhone 11' over 'IPHONE 11' or 'iphone11'), then the latest.
  best as (select distinct on (k) k, nm from names
            order by k, c desc, (nm <> upper(nm) and nm <> lower(nm)) desc, last desc, nm),
  counts as (select k, count(*) n from keyed group by k),
  prices as (select k, price, count(*) n, max(d) last from keyed where price > 0 group by k, price)
  select coalesce(jsonb_agg(jsonb_build_object(
           'key', c.k, 'name', b.nm, 'count', c.n,
           'prices', coalesce((select jsonb_agg(jsonb_build_array(p.price, p.n, to_char(p.last, 'YYYY-MM-DD')) order by p.n desc, p.price)
                                 from prices p where p.k = c.k), '[]'::jsonb))
         order by c.n desc, c.k), '[]'::jsonb)
    into found
    from counts c join best b on b.k = c.k;
  return jsonb_build_object('ok', true, 'models', found);
end
$$;

-- One model's old repairs, newest first: date, customer name, model, what was fixed, amount paid.
-- p_keys: every raw spelling key the website groups under that model (model-names.js), at most 500.
-- Phone numbers are not returned.
drop function if exists public.pf_legacy_model_history(text, date);
drop function if exists public.pf_legacy_model_history(text[], date);
create or replace function public.pf_legacy_model_history(p_keys text[], p_from date default null, p_to date default null)
returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare
  cutoff constant date := date '2026-08-01';
  ks text[];
  found jsonb;
begin
  if not phonefix_private.can_view_model_stats() then
    raise exception 'Your account cannot view model statistics' using errcode='42501';
  end if;
  select coalesce(array_agg(distinct k), '{}') into ks
    from (select phonefix_private.legacy_model_key(x) k from unnest(coalesce(p_keys, '{}')) x) q where k <> '';
  if cardinality(ks) = 0 or cardinality(ks) > 500 then
    raise exception 'Choose a phone model' using errcode='22023';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'date', to_char(r.repair_date, 'YYYY-MM-DD'), 'name', r.name, 'device', r.device,
           'service', r.service, 'paid', r.paid)
         order by r.repair_date desc, r.row_no), '[]'::jsonb)
    into found
    from phonefix_private.legacy_repairs r
   where phonefix_private.legacy_model_key(r.device) = any(ks)
     and r.repair_date < cutoff and (p_from is null or r.repair_date >= p_from) and (p_to is null or r.repair_date <= p_to);
  return jsonb_build_object('ok', true, 'count', jsonb_array_length(found), 'rows', found);
end
$$;

revoke all on function phonefix_private.can_view_model_stats() from public, anon;
revoke all on function public.pf_legacy_model_stats(date, date) from public, anon;
revoke all on function public.pf_legacy_model_history(text[], date, date) from public, anon;
grant execute on function phonefix_private.can_view_model_stats() to authenticated;
grant execute on function public.pf_legacy_model_stats(date, date) to authenticated;
grant execute on function public.pf_legacy_model_history(text[], date, date) to authenticated;

commit;
